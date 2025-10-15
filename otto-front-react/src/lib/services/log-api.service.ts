import api from '../sdk';
import { makeFetch } from '../utils/makeFetch';

export interface ExecutionMetadata {
  executionId: string;
  buildNumber: number;
  executionType: 'BUILD' | 'DEPLOY' | 'ALL';
  status: 'SUCCEEDED' | 'FAILED' | 'IN_PROGRESS' | 'STOPPED' | 'PENDING' | 'NOT_STARTED';
  startedAt: string;
  completedAt?: string;
  updatedAt: string;
  duration?: number;
  commitId?: string;
  commitMessage?: string;
  triggerType?: 'MANUAL' | 'GITHUB_WEBHOOK';
}

export interface LogEntry {
  timestamp: string;
  message: string;
  level: 'INFO' | 'WARN' | 'ERROR' | 'DEBUG';
  groupName?: string;
  streamName?: string;
}

export class LogApiService {
  // Helpers to extract commit info from varying backend schemas
  private pickString(obj: unknown, keys: string[]): string | undefined {
    if (!obj || typeof obj !== 'object') return undefined;
    const record = obj as Record<string, unknown>;
    for (const k of keys) {
      if (k in record && typeof record[k] === 'string' && record[k]) return String(record[k]);
    }
    return undefined;
  }

  private extractFromMetadataLike(exec: Record<string, unknown>): {
    commitId?: string;
    commitMessage?: string;
  } {
    return {
      commitId: this.pickString(exec, ['commit_id', 'commitId', 'commit_sha', 'commitSha']),
      commitMessage: this.pickString(exec, ['commit_message', 'commitMessage', 'message'])
    };
  }

  extractCommitId(exec: Record<string, unknown>): string | undefined {
    return this.extractFromMetadataLike(exec).commitId;
  }

  extractCommitMessage(exec: Record<string, unknown>): string | undefined {
    return this.extractFromMetadataLike(exec).commitMessage;
  }

  async getExecutions(params: {
    projectId: string;
    page?: number;
    pageSize?: number;
    type?: 'BUILD' | 'DEPLOY' | 'ALL';
    status?: string;
  }): Promise<ExecutionMetadata[]> {
    try {
      const executions = await api.functional.logs.executions.getExecutions(makeFetch(), {
        status: params.status,
        executionType: params.type?.toLowerCase(),
        projectId: params.projectId,
        limit: params.pageSize,
        offset: params.page ? (params.page - 1) * (params.pageSize || 20) : undefined
      });

      return executions.map((exec, index: number) => ({
        executionId: exec.executionId,
        buildNumber: parseInt(exec.metadata?.buildNumber as string) || executions.length - index,
        executionType: exec.executionType.toUpperCase() as ExecutionMetadata['executionType'],
        status: exec.status.toUpperCase() as ExecutionMetadata['status'],
        startedAt: exec.startedAt,
        completedAt: exec.completedAt || undefined,
        updatedAt: exec.updatedAt,
        duration: exec.completedAt && exec.startedAt 
          ? new Date(exec.completedAt).getTime() - new Date(exec.startedAt).getTime()
          : undefined,
        commitId: exec.metadata ? this.extractCommitId(exec.metadata) : undefined,
        commitMessage: exec.metadata ? this.extractCommitMessage(exec.metadata) : undefined,
        triggerType: exec.metadata?.triggerType?.toUpperCase() as ExecutionMetadata['triggerType']
      }));
    } catch (error) {
      console.error('Error fetching executions:', error);
      throw error;
    }
  }

  async getExecutionLogs(executionId: string): Promise<LogEntry[]> {
    try {
      const logs = await api.functional.logs.executions.logs.getExecutionLogs(
        makeFetch(),
        executionId
      );

      return logs.map(log => ({
        timestamp: log.timestamp,
        message: log.message,
        level: log.level?.toUpperCase() as LogEntry['level'],
        groupName: log.groupName,
        streamName: log.streamName
      }));
    } catch (error) {
      console.error('Error fetching execution logs:', error);
      throw error;
    }
  }

  async getExecutionDetails(executionId: string) {
    try {
      return await api.functional.logs.executions.details.getExecutionDetails(
        makeFetch(),
        executionId
      );
    } catch (error) {
      console.error('Error fetching execution details:', error);
      throw error;
    }
  }
}

export const logApiService = new LogApiService();