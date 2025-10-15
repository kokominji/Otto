import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { RefreshCw, ChevronRight, House } from 'lucide-react';
import { useExecutions } from '../lib/hooks/useApi';
import { ExecutionMetadata, LogEntry } from '../lib/services/log-api.service';

interface ExecutionListProps {
  projectId: string;
  filterType: 'ALL' | 'BUILD' | 'DEPLOY';
  searchQuery: string;
  selectedExecutionId: string | null;
  onSelect: (executionId: string) => void;
  onGetAllExecutions: () => ExecutionMetadata[];
}

const ExecutionList: React.FC<ExecutionListProps> = ({
  projectId,
  filterType,
  searchQuery,
  selectedExecutionId,
  onSelect,
  onGetAllExecutions
}) => {
  const { getExecutions, loading } = useExecutions(projectId);
  const [executions, setExecutions] = useState<ExecutionMetadata[]>([]);
  const [error, setError] = useState<string | null>(null);

  const loadExecutions = useCallback(async () => {
    try {
      const data = await getExecutions({
        type: filterType === 'ALL' ? undefined : filterType,
        page: 1,
        pageSize: 50
      });
      setExecutions(data);
    } catch (err) {
      setError('실행 기록을 불러오는데 실패했습니다.');
    }
  }, [projectId, filterType, getExecutions]);

  useEffect(() => {
    loadExecutions();
  }, [loadExecutions]);

  // 부모 컴포넌트에 실행 목록 노출
  useEffect(() => {
    onGetAllExecutions = () => executions;
  }, [executions]);

  const filteredExecutions = executions.filter(execution =>
    execution.executionId.toLowerCase().includes(searchQuery.toLowerCase()) ||
    execution.status.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const formatDate = (dateString: string) => {
    try {
      return new Date(dateString).toLocaleString('ko-KR');
    } catch {
      return '날짜 없음';
    }
  };

  const getStatusColor = (status: string) => {
    switch (status.toLowerCase()) {
      case 'succeeded':
        return 'bg-green-100 text-green-800';
      case 'failed':
        return 'bg-red-100 text-red-800';
      case 'in_progress':
        return 'bg-yellow-100 text-yellow-800';
      case 'pending':
        return 'bg-blue-100 text-blue-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-8">
        <RefreshCw className="h-6 w-6 animate-spin text-gray-400" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="py-8 text-center">
        <p className="text-red-600">{error}</p>
        <button
          onClick={loadExecutions}
          className="mt-2 rounded bg-purple-600 px-4 py-2 text-white hover:bg-purple-700"
        >
          다시 시도
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {filteredExecutions.map((execution) => (
        <div
          key={execution.executionId}
          onClick={() => onSelect(execution.executionId)}
          className={`cursor-pointer rounded-lg border p-4 transition-all hover:shadow-md ${
            selectedExecutionId === execution.executionId
              ? 'border-purple-500 bg-purple-50'
              : 'border-gray-200 bg-white hover:border-gray-300'
          }`}
        >
          <div className="flex items-center justify-between">
            <div className="flex-1">
              <div className="flex items-center gap-3">
                <span className="text-sm font-medium text-gray-900">
                  #{execution.buildNumber}
                </span>
                <span
                  className={`rounded-full px-2 py-1 text-xs font-medium ${getStatusColor(execution.status)}`}
                >
                  {execution.status}
                </span>
                <span className="text-sm text-gray-600">
                  {execution.executionType}
                </span>
              </div>
              <div className="mt-1 flex items-center gap-4 text-xs text-gray-500">
                <span>{formatDate(execution.startedAt)}</span>
                {execution.duration && (
                  <span>{Math.round(execution.duration / 1000)}초</span>
                )}
                {execution.commitId && (
                  <span className="font-mono">{execution.commitId.substring(0, 7)}</span>
                )}
              </div>
              {execution.commitMessage && (
                <p className="mt-1 text-xs text-gray-600">{execution.commitMessage}</p>
              )}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
};

interface ExecutionFilterProps {
  filterType: 'ALL' | 'BUILD' | 'DEPLOY';
  searchQuery: string;
  onFilterChange: (type: 'ALL' | 'BUILD' | 'DEPLOY') => void;
  onSearchChange: (query: string) => void;
  isRefreshing: boolean;
  onRefresh: () => void;
}

const ExecutionFilter: React.FC<ExecutionFilterProps> = ({
  filterType,
  searchQuery,
  onFilterChange,
  onSearchChange,
  isRefreshing,
  onRefresh
}) => {
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
      <div className="flex rounded-lg border border-gray-300">
        {(['ALL', 'BUILD', 'DEPLOY'] as const).map((type) => (
          <button
            key={type}
            onClick={() => onFilterChange(type)}
            className={`px-4 py-2 text-sm font-medium transition-colors first:rounded-l-lg last:rounded-r-lg ${
              filterType === type
                ? 'bg-purple-600 text-white'
                : 'bg-white text-gray-700 hover:bg-gray-50'
            }`}
          >
            {type === 'ALL' ? '전체' : type === 'BUILD' ? '빌드' : '배포'}
          </button>
        ))}
      </div>

      <div className="flex-1">
        <input
          type="text"
          placeholder="검색..."
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-purple-500 focus:outline-none focus:ring-1 focus:ring-purple-500"
        />
      </div>

      <button
        onClick={onRefresh}
        disabled={isRefreshing}
        className="flex items-center gap-2 rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
      >
        <RefreshCw className={`h-4 w-4 ${isRefreshing ? 'animate-spin' : ''}`} />
        새로고침
      </button>
    </div>
  );
};

interface LogDrawerProps {
  executionId: string | null;
  isOpen: boolean;
  onClose: () => void;
  onPrevious: () => void;
  onNext: () => void;
  hasPrevious: boolean;
  hasNext: boolean;
}

const LogDrawer: React.FC<LogDrawerProps> = ({
  executionId,
  isOpen,
  onClose,
  onPrevious,
  onNext,
  hasPrevious,
  hasNext
}) => {
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const { getExecutionLogs } = useExecutions('');

  useEffect(() => {
    if (executionId && isOpen) {
      loadLogs();
    }
  }, [executionId, isOpen]);

  const loadLogs = async () => {
    if (!executionId) return;
    
    setLoading(true);
    try {
      const data = await getExecutionLogs(executionId);
      setLogs(data);
    } catch (err) {
      console.error('Error loading logs:', err);
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen || !executionId) return null;

  return (
    <div className="fixed inset-0 z-50 flex">
      <div className="flex-1 bg-gray-900 text-gray-100">
        <div className="flex h-full flex-col">
          <div className="flex items-center justify-between border-b border-gray-700 p-4">
            <div className="flex items-center gap-4">
              <h3 className="text-lg font-semibold">실행 로그</h3>
              <span className="text-sm text-gray-400">{executionId}</span>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={onPrevious}
                disabled={!hasPrevious}
                className="rounded px-3 py-1 text-sm disabled:opacity-50"
              >
                이전
              </button>
              <button
                onClick={onNext}
                disabled={!hasNext}
                className="rounded px-3 py-1 text-sm disabled:opacity-50"
              >
                다음
              </button>
              <button
                onClick={onClose}
                className="rounded px-4 py-2 text-sm text-white"
              >
                닫기
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-auto p-4">
            {loading ? (
              <div className="flex items-center justify-center py-8">
                <RefreshCw className="h-6 w-6 animate-spin" />
              </div>
            ) : (
              <div className="space-y-1 font-mono text-sm">
                {logs.map((log, index) => (
                  <div key={index} className="flex items-start gap-2">
                    <span className="text-gray-500">
                      {new Date(log.timestamp).toLocaleTimeString()}
                    </span>
                    <span className={`font-medium ${
                      log.level === 'ERROR' ? 'text-red-400' :
                      log.level === 'WARN' ? 'text-yellow-400' :
                      log.level === 'INFO' ? 'text-blue-400' :
                      'text-gray-400'
                    }`}>
                      {log.level}
                    </span>
                    <span className="flex-1">{log.message}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

const ProjectLogsPage: React.FC = () => {
  const { project_id } = useParams<{ project_id: string }>();
  const navigate = useNavigate();
  
  const [projectName, setProjectName] = useState('Loading...');
  const [selectedExecutionId, setSelectedExecutionId] = useState<string | null>(null);
  const [filterType, setFilterType] = useState<'ALL' | 'BUILD' | 'DEPLOY'>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [allExecutions, setAllExecutions] = useState<ExecutionMetadata[]>([]);

  useEffect(() => {
    loadProjectInfo();
  }, [project_id]);

  const loadProjectInfo = async () => {
    try {
      // 프로젝트 정보 로드 (실제 API 호출 필요)
      setProjectName('프로젝트'); 
    } catch (err) {
      console.error('Error loading project info:', err);
      setProjectName('프로젝트');
    }
  };

  const handleExecutionSelect = (executionId: string) => {
    setSelectedExecutionId(executionId);
    setIsDrawerOpen(true);
  };

  const handleRefresh = async () => {
    setIsRefreshing(true);
    // 실제 새로고침 로직 구현
    setTimeout(() => setIsRefreshing(false), 1000);
  };

  const getAllExecutionIds = (): string[] => {
    return allExecutions.map(exec => exec.executionId);
  };

  const navigateExecution = (direction: 'prev' | 'next') => {
    const allIds = getAllExecutionIds();
    if (!selectedExecutionId || allIds.length === 0) return;

    const currentIndex = allIds.indexOf(selectedExecutionId);
    if (currentIndex === -1) return;

    let newIndex;
    if (direction === 'prev') {
      newIndex = Math.max(0, currentIndex - 1);
    } else {
      newIndex = Math.min(allIds.length - 1, currentIndex + 1);
    }

    if (newIndex !== currentIndex) {
      setSelectedExecutionId(allIds[newIndex]);
    }
  };

  const currentIndex = selectedExecutionId ? getAllExecutionIds().indexOf(selectedExecutionId) : -1;
  const hasPrevious = currentIndex > 0;
  const hasNext = currentIndex >= 0 && currentIndex < getAllExecutionIds().length - 1;

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="container mx-auto px-4 py-8">
        {/* Breadcrumb */}
        <nav className="mb-6 flex items-center space-x-2 text-sm">
          <button
            onClick={() => navigate('/projects')}
            className="flex items-center gap-1 text-gray-600 hover:text-gray-900"
          >
            <House className="h-4 w-4" />
            프로젝트
          </button>
          <ChevronRight className="h-4 w-4 text-gray-400" />
          <span className="font-medium text-gray-900">{projectName}</span>
          <ChevronRight className="h-4 w-4 text-gray-400" />
          <span className="text-gray-600">로그</span>
        </nav>

        {/* Header */}
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-gray-900">실행 로그</h1>
          <p className="mt-1 text-gray-600">
            {projectName} 프로젝트의 CI/CD 실행 기록을 확인할 수 있습니다
          </p>
        </div>

        {/* Filter */}
        <div className="mb-6">
          <ExecutionFilter
            filterType={filterType}
            searchQuery={searchQuery}
            onFilterChange={setFilterType}
            onSearchChange={setSearchQuery}
            isRefreshing={isRefreshing}
            onRefresh={handleRefresh}
          />
        </div>

        {/* Execution List */}
        <div className="rounded-lg border border-gray-200 bg-white p-6">
          <h2 className="mb-4 text-lg font-semibold text-gray-900">실행 기록</h2>
          {project_id && (
            <ExecutionList
              projectId={project_id}
              filterType={filterType}
              searchQuery={searchQuery}
              selectedExecutionId={selectedExecutionId}
              onSelect={handleExecutionSelect}
              onGetAllExecutions={() => allExecutions}
            />
          )}
        </div>

        {/* Log Drawer */}
        <LogDrawer
          executionId={selectedExecutionId}
          isOpen={isDrawerOpen}
          onClose={() => setIsDrawerOpen(false)}
          onPrevious={() => navigateExecution('prev')}
          onNext={() => navigateExecution('next')}
          hasPrevious={hasPrevious}
          hasNext={hasNext}
        />
      </div>
    </div>
  );
};

export default ProjectLogsPage;
