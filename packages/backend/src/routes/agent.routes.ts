import { Router, Response } from 'express';
import { requireAuth, AuthRequest } from '../middleware/auth.middleware';
import { AgentOrchestrator } from '../orchestrator/AgentOrchestrator';
import { AgentEvent, AgentTask } from '../models';

export const agentRouter = Router();

/**
 * Get status of all 8 autonomous agents
 */
agentRouter.get('/status', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const orchestrator = AgentOrchestrator.getInstance();
    const agents = orchestrator.getAllAgentsStatus();
    const emergencyStopped = orchestrator.isEmergencyStopped();

    res.json({
      emergencyStopped,
      agentCount: agents.length,
      agents
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

/**
 * Control agent state or trigger task
 */
agentRouter.post('/action', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const { agentRole, action, taskType, payload } = req.body;
    const orchestrator = AgentOrchestrator.getInstance();

    if (action === 'emergency_stop') {
      orchestrator.emergencyStop();
      res.json({ message: 'Emergency stop activated across all agents.' });
      return;
    }

    if (action === 'resume_all') {
      orchestrator.resumeFromEmergency();
      res.json({ message: 'All agents resumed from emergency stop.' });
      return;
    }

    const agent = orchestrator.getAgent(agentRole);
    if (!agent) {
      res.status(404).json({ error: `Agent not found: ${agentRole}` });
      return;
    }

    switch (action) {
      case 'start':
        await agent.start();
        break;
      case 'pause':
        await agent.pause();
        break;
      case 'resume':
        await agent.resume();
        break;
      case 'stop':
        await agent.stop();
        break;
      case 'trigger_task':
        const taskResult = await orchestrator.dispatchTask(agentRole, taskType || 'MANUAL_TRIGGER', payload || {}, {
          userId: req.userId
        });
        res.json({ message: 'Task dispatched successfully', result: taskResult });
        return;
      default:
        res.status(400).json({ error: `Unknown action: ${action}` });
        return;
    }

    res.json({ message: `Action ${action} executed for ${agentRole}`, status: agent.getStatus() });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

/**
 * Get live agent event logs
 */
agentRouter.get('/logs', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const { role, limit = '50' } = req.query;
    const query: any = {};
    if (role && role !== 'all') {
      query.agentRole = role;
    }

    const logs = await AgentEvent.find(query)
      .sort({ createdAt: -1 })
      .limit(parseInt(limit as string, 10));

    res.json(logs);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

/**
 * Get agent task execution queue and history
 */
agentRouter.get('/tasks', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const tasks = await AgentTask.find()
      .sort({ createdAt: -1 })
      .limit(50);
    res.json(tasks);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

