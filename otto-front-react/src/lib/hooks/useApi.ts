import { useState, useCallback } from 'react';
import api from '../sdk';
import { makeFetch } from '../utils/makeFetch';
import { logApiService, ExecutionMetadata, LogEntry } from '../services/log-api.service';

export function useProjects() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const getProjects = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await api.functional.projects.getProjects(makeFetch());
      return Array.isArray(data) ? data : data?.projects || [];
    } catch (err) {
      const errorMessage = 'Failed to load projects';
      setError(errorMessage);
      throw new Error(errorMessage);
    } finally {
      setLoading(false);
    }
  }, []);

  const createProject = useCallback(async (projectData: any) => {
    setLoading(true);
    setError(null);
    try {
      return await api.functional.projects.createProject(makeFetch(), projectData);
    } catch (err) {
      const errorMessage = 'Failed to create project';
      setError(errorMessage);
      throw new Error(errorMessage);
    } finally {
      setLoading(false);
    }
  }, []);

  const updateProject = useCallback(async (projectId: string, updateData: any) => {
    setLoading(true);
    setError(null);
    try {
      return await api.functional.projects.updateProject(makeFetch(), projectId, updateData);
    } catch (err) {
      const errorMessage = 'Failed to update project';
      setError(errorMessage);
      throw new Error(errorMessage);
    } finally {
      setLoading(false);
    }
  }, []);

  const deleteProject = useCallback(async (projectId: string) => {
    setLoading(true);
    setError(null);
    try {
      await api.functional.projects.deleteProject(makeFetch(), projectId);
    } catch (err) {
      const errorMessage = 'Failed to delete project';
      setError(errorMessage);
      throw new Error(errorMessage);
    } finally {
      setLoading(false);
    }
  }, []);

  return {
    loading,
    error,
    getProjects,
    createProject,
    updateProject,
    deleteProject
  };
}

export function usePipelines(projectId: string) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const getPipelines = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      return await api.functional.pipelines.projects.getProjectPipelines(makeFetch(), projectId);
    } catch (err) {
      const errorMessage = 'Failed to load pipelines';
      setError(errorMessage);
      throw new Error(errorMessage);
    } finally {
      setLoading(false);
    }
  }, [projectId]);

  const getPipeline = useCallback(async (pipelineId: string) => {
    setLoading(true);
    setError(null);
    try {
      return await api.functional.pipelines.getPipelineById(makeFetch(), pipelineId);
    } catch (err) {
      const errorMessage = 'Failed to load pipeline';
      setError(errorMessage);
      throw new Error(errorMessage);
    } finally {
      setLoading(false);
    }
  }, []);

  const updatePipeline = useCallback(async (pipelineId: string, updateData: any) => {
    setLoading(true);
    setError(null);
    try {
      return await api.functional.pipelines.updatePipeline(makeFetch(), pipelineId, updateData);
    } catch (err) {
      const errorMessage = 'Failed to update pipeline';
      setError(errorMessage);
      throw new Error(errorMessage);
    } finally {
      setLoading(false);
    }
  }, []);

  const executePipeline = useCallback(async (pipelineId: string) => {
    setLoading(true);
    setError(null);
    try {
      return await api.functional.pipelines.execute.executePipeline(makeFetch(), pipelineId);
    } catch (err) {
      const errorMessage = 'Failed to execute pipeline';
      setError(errorMessage);
      throw new Error(errorMessage);
    } finally {
      setLoading(false);
    }
  }, []);

  return {
    loading,
    error,
    getPipelines,
    getPipeline,
    updatePipeline,
    executePipeline
  };
}

export function useExecutions(projectId: string) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const getExecutions = useCallback(async (params: {
    page?: number;
    pageSize?: number;
    type?: 'BUILD' | 'DEPLOY' | 'ALL';
    status?: string;
  }) => {
    setLoading(true);
    setError(null);
    try {
      return await logApiService.getExecutions({
        projectId,
        ...params
      });
    } catch (err) {
      const errorMessage = 'Failed to load executions';
      setError(errorMessage);
      throw new Error(errorMessage);
    } finally {
      setLoading(false);
    }
  }, [projectId]);

  const getExecutionLogs = useCallback(async (executionId: string): Promise<LogEntry[]> => {
    setLoading(true);
    setError(null);
    try {
      return await logApiService.getExecutionLogs(executionId);
    } catch (err) {
      const errorMessage = 'Failed to load execution logs';
      setError(errorMessage);
      throw new Error(errorMessage);
    } finally {
      setLoading(false);
    }
  }, []);

  const getExecutionDetails = useCallback(async (executionId: string) => {
    setLoading(true);
    setError(null);
    try {
      return await logApiService.getExecutionDetails(executionId);
    } catch (err) {
      const errorMessage = 'Failed to load execution details';
      setError(errorMessage);
      throw new Error(errorMessage);
    } finally {
      setLoading(false);
    }
  }, []);

  return {
    loading,
    error,
    getExecutions,
    getExecutionLogs,
    getExecutionDetails
  };
}

export function useGitHub() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const getInstallations = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      return await api.functional.github_app.installations.getUserInstallations(makeFetch());
    } catch (err) {
      const errorMessage = 'Failed to load GitHub installations';
      setError(errorMessage);
      throw new Error(errorMessage);
    } finally {
      setLoading(false);
    }
  }, []);

  const getInstallationRepositories = useCallback(async (installationId: string) => {
    setLoading(true);
    setError(null);
    try {
      return await api.functional.github_app.installations.repositories.getInstallationRepositories(
        makeFetch(),
        installationId
      );
    } catch (err) {
      const errorMessage = 'Failed to load repositories';
      setError(errorMessage);
      throw new Error(errorMessage);
    } finally {
      setLoading(false);
    }
  }, []);

  const getInstallationUrl = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      return await api.functional.github_app.installation_url.getInstallationUrl(makeFetch());
    } catch (err) {
      const errorMessage = 'Failed to get installation URL';
      setError(errorMessage);
      throw new Error(errorMessage);
    } finally {
      setLoading(false);
    }
  }, []);

  return {
    loading,
    error,
    getInstallations,
    getInstallationRepositories,
    getInstallationUrl
  };
}
