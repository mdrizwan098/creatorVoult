import { Router, Response } from 'express';
import multer from 'multer';
import { ContentItem, BackupJob, ContentManifest, StorageReplica, OwnershipProof } from '../models';
import { requireAuth, AuthRequest } from '../middleware/auth.middleware';
import { CryptoService } from '../services/crypto.service';
import { StorageService } from '../services/storage.service';
import { EventBus } from '../orchestrator/EventBus';
import { SystemEventType } from '@creatorvault/shared';

export const contentRouter = Router();

const upload = multer({
  limits: { fileSize: 100 * 1024 * 1024 }, // 100 MB max per item
  storage: multer.memoryStorage()
});

/**
 * Upload and initiate autonomous backup pipeline
 */
contentRouter.post('/upload', requireAuth, upload.single('file'), async (req: AuthRequest, res: Response) => {
  try {
    const user = req.user!;
    const { title, description, contentType, platformSource, tags } = req.body;

    let fileBuffer = req.file?.buffer;
    let sizeBytes = req.file?.size || 0;
    let mimeType = req.file?.mimetype || 'application/octet-stream';

    // If no binary file sent, support text/metadata content
    if (!fileBuffer) {
      fileBuffer = Buffer.from(req.body.content || `Vault Item Payload: ${title}`);
      sizeBytes = fileBuffer.length;
      mimeType = 'text/plain';
    }

    // 1. Calculate original file SHA-256
    const originalChecksum = CryptoService.sha256(fileBuffer);

    // 2. Encrypt with AES-256-GCM
    const encResult = CryptoService.encryptAesGcm(fileBuffer);
    const encryptedChecksum = CryptoService.sha256(encResult.encryptedData);

    // 3. Create ContentItem document in DB
    const item = await ContentItem.create({
      userId: user._id,
      creatorId: user.creatorId,
      title: title || 'Untitled Vault Item',
      description,
      contentType: contentType || 'document',
      mimeType,
      sizeBytes,
      originalChecksumSha256: originalChecksum,
      encryptedChecksumSha256: encryptedChecksum,
      platformSource: platformSource || 'direct_upload',
      status: 'detected',
      tags: tags ? (typeof tags === 'string' ? tags.split(',') : tags) : []
    });

    // 4. Create BackupJob to trigger the autonomous BackupAgent pipeline
    const job = await BackupJob.create({
      userId: user._id,
      contentId: item._id,
      status: 'queued',
      progress: 0,
      step: 'detection'
    });

    // 5. Publish NEW_CONTENT_DETECTED event to EventBus
    EventBus.getInstance().publish({
      eventId: `upload_${item._id}`,
      type: SystemEventType.NEW_CONTENT_DETECTED,
      userId: user._id.toString(),
      creatorId: user.creatorId,
      timestamp: new Date().toISOString(),
      data: {
        contentId: item._id,
        jobId: job._id,
        title: item.title,
        sizeBytes
      }
    });

    res.status(201).json({
      contentItem: item,
      backupJob: job
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

/**
 * List creator content with search, filters, pagination
 */
contentRouter.get('/list', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const user = req.user!;
    const { platform, status, search, page = '1', limit = '20' } = req.query;

    const query: any = { creatorId: user.creatorId };

    if (platform && platform !== 'all') {
      query.platformSource = platform;
    }
    if (status && status !== 'all') {
      query.status = status;
    }
    if (search) {
      query.title = { $regex: search, $options: 'i' };
    }

    const p = parseInt(page as string, 10);
    const l = parseInt(limit as string, 10);

    const [items, total] = await Promise.all([
      ContentItem.find(query)
        .sort({ createdAt: -1 })
        .skip((p - 1) * l)
        .limit(l),
      ContentItem.countDocuments(query)
    ]);

    res.json({
      items,
      total,
      page: p,
      totalPages: Math.ceil(total / l)
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

/**
 * Get Content Item Details with Manifest, Replicas, and Proofs
 */
contentRouter.get('/:id', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const item = await ContentItem.findOne({ _id: req.params.id, creatorId: req.creatorId });
    if (!item) {
      res.status(404).json({ error: 'Content item not found.' });
      return;
    }

    const [manifest, proof] = await Promise.all([
      ContentManifest.findOne({ contentId: item._id }),
      OwnershipProof.findOne({ contentId: item._id })
    ]);

    res.json({
      content: item,
      manifest,
      proof
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

/**
 * Download Content Item with failover
 */
contentRouter.get('/:id/download', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const item = await ContentItem.findOne({ _id: req.params.id, creatorId: req.creatorId });
    if (!item || !item.primaryCid) {
      res.status(404).json({ error: 'Content or CID not available for download.' });
      return;
    }

    // Retrieve via StorageService with automated failover
    const dataBuffer = await StorageService.retrieve(item.primaryCid);

    res.setHeader('Content-Type', item.mimeType || 'application/octet-stream');
    res.setHeader('Content-Disposition', `attachment; filename="${item.title.replace(/[^a-zA-Z0-9._-]/g, '_')}.enc"`);
    res.send(dataBuffer);
  } catch (err: any) {
    res.status(500).json({ error: `Retrieval failed: ${err.message}` });
  }
});

/**
 * Delete Content Item
 */
contentRouter.delete('/:id', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const item = await ContentItem.findOneAndUpdate(
      { _id: req.params.id, creatorId: req.creatorId },
      { status: 'deleted' },
      { new: true }
    );
    if (!item) {
      res.status(404).json({ error: 'Content item not found.' });
      return;
    }
    res.json({ message: 'Content item marked as deleted.', item });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

