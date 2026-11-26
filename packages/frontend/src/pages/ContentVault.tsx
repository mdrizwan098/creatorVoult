import React, { useEffect, useState } from 'react';
import {
  FolderLock,
  Search,
  Filter,
  Download,
  Trash2,
  ExternalLink,
  ShieldCheck,
  CheckCircle,
  FileText,
  Video,
  Image as ImageIcon,
  Music,
  Archive,
  RefreshCw
} from 'lucide-react';
import { api } from '../lib/api';
import { Card } from '../components/Card';
import { Badge } from '../components/Badge';
import { Modal } from '../components/Modal';

export const ContentVault: React.FC = () => {
  const [items, setItems] = useState<any[]>([]);
  const [search, setSearch] = useState('');
  const [platformFilter, setPlatformFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [selectedItem, setSelectedItem] = useState<any>(null);
  const [manifestDetails, setManifestDetails] = useState<any>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const fetchItems = async () => {
    setLoading(true);
    try {
      const res = await api.get('/content/list', {
        params: {
          search: search || undefined,
          platform: platformFilter !== 'all' ? platformFilter : undefined,
          status: statusFilter !== 'all' ? statusFilter : undefined
        }
      });
      setItems(res.data.items || []);
    } catch (err) {
      console.warn('Failed to fetch content list:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchItems();
  }, [platformFilter, statusFilter]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchItems();
  };

  const openItemDetails = async (item: any) => {
    setSelectedItem(item);
    setIsModalOpen(true);
    try {
      const res = await api.get(`/content/${item._id}`);
      setManifestDetails(res.data);
    } catch (err) {
      console.warn('Failed to load item manifest:', err);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this content item?')) return;
    try {
      await api.delete(`/content/${id}`);
      fetchItems();
    } catch (err: any) {
      alert(err.message || 'Delete failed');
    }
  };

  const getIcon = (type: string) => {
    switch (type) {
      case 'image': return ImageIcon;
      case 'video': return Video;
      case 'audio': return Music;
      case 'archive': return Archive;
      default: return FileText;
    }
  };

  return (
    <div className="space-y-8 animate-fade-in">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-2 border-b border-indigo-950/60">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
            Content Vault
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Encrypted Content Repository with Verified Multihash CIDs
          </p>
        </div>
        <button
          onClick={fetchItems}
          className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-900 border border-indigo-950 hover:border-indigo-500/30 text-slate-300 text-xs font-semibold transition"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Refresh Vault</span>
        </button>
      </div>

      {/* Filter and Search Bar */}
      <div className="glass-card rounded-2xl p-4 flex flex-col sm:flex-row items-center gap-4">
        <form onSubmit={handleSearchSubmit} className="flex-1 w-full relative">
          <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search content by title, tags, or description..."
            className="w-full pl-10 pr-4 py-2 rounded-xl bg-slate-900/80 border border-indigo-950 focus:border-indigo-500 focus:outline-none text-white text-xs transition"
          />
        </form>

        <div className="flex items-center gap-3 w-full sm:w-auto">
          <select
            value={platformFilter}
            onChange={(e) => setPlatformFilter(e.target.value)}
            className="px-3 py-2 rounded-xl bg-slate-900 border border-indigo-950 text-slate-300 text-xs focus:outline-none"
          >
            <option value="all">All Sources</option>
            <option value="direct_upload">Direct Upload</option>
            <option value="instagram">Instagram</option>
            <option value="youtube">YouTube</option>
            <option value="facebook">Facebook</option>
            <option value="x">X / Twitter</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 rounded-xl bg-slate-900 border border-indigo-950 text-slate-300 text-xs focus:outline-none"
          >
            <option value="all">All Statuses</option>
            <option value="verified">Verified</option>
            <option value="backed_up">Backed Up</option>
            <option value="encrypted">Encrypted</option>
            <option value="detected">Detected</option>
          </select>
        </div>
      </div>

      {/* Content Grid */}
      {loading ? (
        <p className="text-center py-16 text-xs text-slate-500">Loading Content Vault...</p>
      ) : items.length === 0 ? (
        <Card className="text-center py-16">
          <FolderLock className="w-12 h-12 text-slate-600 mx-auto mb-3" />
          <p className="text-base font-semibold text-white">No Content Matches Filter</p>
          <p className="text-xs text-slate-400 mt-1">Try clearing your filters or upload a new content package.</p>
        </Card>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {items.map((item) => {
            const Icon = getIcon(item.contentType);
            return (
              <div
                key={item._id}
                className="glass-card rounded-2xl p-5 border border-indigo-500/15 hover:border-indigo-500/40 transition flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between gap-2 mb-3">
                    <div className="w-9 h-9 rounded-xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400 shrink-0">
                      <Icon className="w-4 h-4" />
                    </div>
                    <Badge
                      variant={
                        item.status === 'verified'
                          ? 'success'
                          : item.status === 'backed_up'
                          ? 'cyan'
                          : 'warning'
                      }
                    >
                      {item.status}
                    </Badge>
                  </div>

                  <h3 className="text-sm font-bold text-white line-clamp-1">{item.title}</h3>
                  <p className="text-xs text-slate-400 mt-1 line-clamp-2">
                    {item.description || 'No description provided.'}
                  </p>

                  <div className="mt-4 pt-3 border-t border-indigo-500/10 space-y-1.5 font-mono text-[11px]">
                    <div className="flex justify-between text-slate-400">
                      <span>Source:</span>
                      <span className="text-slate-200 capitalize">{item.platformSource}</span>
                    </div>
                    <div className="flex justify-between text-slate-400">
                      <span>CID:</span>
                      <span className="text-cyan-400 font-bold truncate max-w-[130px]">
                        {item.primaryCid || 'Pending Pin'}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="mt-5 pt-3 border-t border-indigo-500/10 flex items-center justify-between">
                  <button
                    onClick={() => openItemDetails(item)}
                    className="text-xs font-semibold text-indigo-400 hover:text-indigo-300"
                  >
                    View Manifest
                  </button>

                  <div className="flex items-center gap-2">
                    {item.primaryCid && (
                      <a
                        href={`/api/content/${item._id}/download`}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-cyan-400 hover:bg-slate-800 transition"
                        title="Download Recovered Content"
                      >
                        <Download className="w-4 h-4" />
                      </a>
                    )}
                    <button
                      onClick={() => handleDelete(item._id)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-slate-800 transition"
                      title="Delete"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Manifest & Proof Inspector Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={`Content Manifest: ${selectedItem?.title}`}
      >
        {selectedItem && (
          <div className="space-y-4 text-xs font-mono">
            <div className="p-4 rounded-xl bg-slate-900/80 border border-indigo-950 space-y-2">
              <p className="text-slate-400">Original SHA-256 Checksum:</p>
              <p className="text-cyan-300 break-all">{selectedItem.originalChecksumSha256}</p>

              <p className="text-slate-400 mt-2">Encrypted SHA-256 Checksum (AES-256-GCM):</p>
              <p className="text-purple-300 break-all">{selectedItem.encryptedChecksumSha256 || 'Pending'}</p>

              <p className="text-slate-400 mt-2">Primary IPFS CID:</p>
              <p className="text-emerald-300 break-all">{selectedItem.primaryCid || 'Pending Pin'}</p>
            </div>

            {manifestDetails?.manifest && (
              <div className="p-4 rounded-xl bg-slate-900/80 border border-indigo-950 space-y-2">
                <p className="text-slate-400">Multi-Provider Replicas:</p>
                {manifestDetails.manifest.replicas?.map((r: any, idx: number) => (
                  <div key={idx} className="flex items-center justify-between py-1 text-slate-200">
                    <span className="capitalize">{r.provider}:</span>
                    <span className="text-cyan-400">{r.cid}</span>
                  </div>
                ))}
              </div>
            )}

            {manifestDetails?.proof && (
              <div className="p-4 rounded-xl bg-slate-900/80 border border-indigo-950 space-y-2">
                <p className="text-slate-400">Blockchain Proof Commitment:</p>
                <div className="flex justify-between">
                  <span className="text-slate-400">Tx Hash:</span>
                  <span className="text-cyan-300 truncate max-w-[200px]">{manifestDetails.proof.transactionHash}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Contract:</span>
                  <span className="text-slate-200 truncate max-w-[200px]">{manifestDetails.proof.contractAddress}</span>
                </div>
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
};

