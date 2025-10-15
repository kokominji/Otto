import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Plus,
  Search,
  Calendar,
  Settings,
  Play,
  Trash2,
  FileText,
  ArrowLeft,
  House,
  ChevronRight,
  Check,
  X
} from 'lucide-react';
import BuildStatus from '../components/BuildStatus';

interface Pipeline {
  pipelineId: string;
  pipelineName: string;
  createdAt?: string;
  updatedAt?: string;
}

interface ProjectInfo {
  name: string;
}

const ProjectPipelinesPage: React.FC = () => {
  const { project_id } = useParams<{ project_id: string }>();
  const navigate = useNavigate();
  const [pipelines, setPipelines] = useState<Pipeline[]>([]);
  const [projectInfo, setProjectInfo] = useState<ProjectInfo | null>(null);
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [error, setError] = useState('');
  const [deleteModal, setDeleteModal] = useState<{
    show: boolean;
    pipelineId: string;
    pipelineName: string;
  }>({
    show: false,
    pipelineId: '',
    pipelineName: ''
  });
  const [isDeleting, setIsDeleting] = useState(false);
  const [editingPipelineName, setEditingPipelineName] = useState<{
    id: string;
    value: string;
  } | null>(null);
  const [savingPipelineId, setSavingPipelineId] = useState<string | null>(null);

  const filteredPipelines = pipelines.filter((pipeline) =>
    pipeline.pipelineName.toLowerCase().includes(searchTerm.toLowerCase())
  );

  useEffect(() => {
    loadPipelinesAndProjectInfo();
  }, []);

  const loadProjectInfo = async () => {
    try {
      const response = await fetch(`/api/projects/${project_id}`);
      const project = await response.json();
      if (project) {
        setProjectInfo({ name: project.projectName });
      }
    } catch (err) {
      console.error('Error loading project info:', err);
      setProjectInfo({ name: '프로젝트' });
    }
  };

  const loadPipelines = async () => {
    setLoading(true);
    setError('');

    try {
      const response = await fetch(`/api/projects/${project_id}/pipelines`);
      const data = await response.json();
      
      if (Array.isArray(data)) {
        setPipelines(data);
      } else {
        setPipelines([]);
      }
    } catch (err) {
      setError('파이프라인을 불러오는데 실패했습니다');
      console.error('Error loading pipelines:', err);
      setPipelines([]);
    }

    setLoading(false);
  };

  const loadPipelinesAndProjectInfo = async () => {
    await Promise.all([loadPipelines(), loadProjectInfo()]);
  };

  const handleCreatePipeline = () => {
    navigate(`/projects/${project_id}/pipelines/new`);
  };

  const handlePipelineClick = (pipelineId: string) => {
    navigate(`/projects/${project_id}/pipelines/${pipelineId}`);
  };

  const handlePipelineLogsClick = (pipelineId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    navigate(`/projects/${project_id}/pipelines/${pipelineId}/logs`);
  };

  const formatDate = (dateString?: string) => {
    if (!dateString) return '날짜 없음';
    try {
      return new Date(dateString).toLocaleDateString('ko-KR', {
        year: 'numeric',
        month: 'long',
        day: 'numeric'
      });
    } catch {
      return '날짜 없음';
    }
  };

  const showDeleteConfirm = (pipelineId: string, pipelineName: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setDeleteModal({
      show: true,
      pipelineId,
      pipelineName
    });
  };

  const cancelDelete = () => {
    setDeleteModal({
      show: false,
      pipelineId: '',
      pipelineName: ''
    });
  };

  const confirmDelete = async () => {
    if (!deleteModal.pipelineId) return;

    setIsDeleting(true);
    setError('');

    try {
      await fetch(`/api/projects/${project_id}/pipelines/${deleteModal.pipelineId}`, {
        method: 'DELETE'
      });

      setPipelines(prev => prev.filter(p => p.pipelineId !== deleteModal.pipelineId));
      cancelDelete();
    } catch (err) {
      console.error('Error deleting pipeline:', err);
      setError('파이프라인 삭제에 실패했습니다.');
    } finally {
      setIsDeleting(false);
    }
  };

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
          <span className="font-medium text-gray-900">
            {projectInfo?.name || '프로젝트'}
          </span>
        </nav>

        {/* Header */}
        <div className="mb-8 flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">파이프라인</h1>
            <p className="mt-1 text-gray-600">
              {projectInfo?.name} 프로젝트의 CI/CD 파이프라인을 관리합니다
            </p>
          </div>

          <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
            <div className="relative">
              <Search className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                placeholder="파이프라인 검색..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full rounded-lg border border-gray-300 py-2 pr-4 pl-10 focus:border-transparent focus:ring-2 focus:ring-purple-500 focus:outline-none sm:w-64"
              />
            </div>

            <button
              onClick={handleCreatePipeline}
              className="flex cursor-pointer items-center gap-2 rounded-lg bg-purple-600 px-4 py-2 text-white transition-colors hover:bg-purple-700"
            >
              <Plus className="h-4 w-4" />
              <span>파이프라인 생성</span>
            </button>
          </div>
        </div>

        {/* Loading State */}
        {loading ? (
          <div className="flex h-64 items-center justify-center">
            <div className="h-12 w-12 animate-spin rounded-full border-b-2 border-purple-600"></div>
          </div>
        ) : error ? (
          /* Error State */
          <div className="py-12 text-center">
            <h3 className="mb-2 text-lg font-semibold text-red-600">오류가 발생했습니다</h3>
            <p className="mb-6 text-gray-600">{error}</p>
            <button
              onClick={loadPipelines}
              className="rounded-lg bg-purple-600 px-6 py-3 font-medium text-white transition-colors hover:bg-purple-700"
            >
              다시 시도
            </button>
          </div>
        ) : (
          /* Pipeline Cards */
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {/* Empty State */}
            {filteredPipelines.length === 0 ? (
              <div className="col-span-full">
                <div className="py-16 text-center">
                  <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-gray-100">
                    <Plus className="h-8 w-8 text-gray-400" />
                  </div>
                  <h3 className="mb-2 text-lg font-semibold text-gray-900">파이프라인이 없습니다</h3>
                  <p className="mb-6 text-gray-600">
                    첫 번째 파이프라인을 생성하여 CI/CD 워크플로우를 구축해보세요
                  </p>
                  <button
                    onClick={handleCreatePipeline}
                    className="cursor-pointer rounded-lg bg-purple-600 px-6 py-3 font-medium text-white transition-colors hover:bg-purple-700"
                  >
                    파이프라인 생성하기
                  </button>
                </div>
              </div>
            ) : (
              <>
                {/* Create New Pipeline Card */}
                <button
                  type="button"
                  onClick={handleCreatePipeline}
                  className="group flex min-h-[200px] w-full cursor-pointer items-center justify-center rounded-lg border-2 border-dashed border-gray-300 bg-white p-6 shadow-sm transition-all hover:border-purple-400 hover:shadow-md focus:border-purple-500 focus:ring-2 focus:ring-purple-500 focus:ring-offset-2 focus:outline-none"
                >
                  <div className="text-center">
                    <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-lg bg-purple-100 transition-colors group-hover:bg-purple-200">
                      <Plus className="h-6 w-6 text-purple-600" />
                    </div>
                    <h3 className="mb-2 text-lg font-medium text-gray-900">새 파이프라인 생성</h3>
                    <p className="text-sm text-gray-600">
                      블록을 드래그하여<br />새로운 CI/CD 파이프라인을 만들어보세요
                    </p>
                  </div>
                </button>

                {/* Existing Pipeline Cards */}
                {filteredPipelines.map((pipeline) => (
                  <div
                    key={pipeline.pipelineId}
                    className="group relative cursor-pointer rounded-lg border border-gray-200 bg-white p-6 shadow-sm transition-all duration-200 hover:-translate-y-1 hover:border-purple-200 hover:shadow-lg"
                    onClick={() => handlePipelineClick(pipeline.pipelineId)}
                  >
                    <div className="mb-4 flex items-start justify-between gap-4">
                      <div className="flex-1">
                        <h3 className="text-lg font-semibold text-gray-900">
                          {pipeline.pipelineName}
                        </h3>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={(e) => handlePipelineLogsClick(pipeline.pipelineId, e)}
                          className="rounded p-1 transition-colors hover:bg-blue-50"
                          title="로그 보기"
                        >
                          <FileText className="h-4 w-4 cursor-pointer text-blue-500" />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => showDeleteConfirm(pipeline.pipelineId, pipeline.pipelineName, e)}
                          className="rounded p-1 transition-colors hover:bg-red-50"
                          title="파이프라인 삭제"
                        >
                          <Trash2 className="h-4 w-4 cursor-pointer text-red-500" />
                        </button>
                      </div>
                    </div>

                    <div className="space-y-2 text-sm">
                      {pipeline.createdAt && (
                        <div className="flex items-center gap-2 text-gray-600">
                          <Calendar className="h-4 w-4" />
                          <span>{formatDate(pipeline.createdAt)}</span>
                        </div>
                      )}
                    </div>

                    <div className="mt-4 border-t border-gray-100 pt-4">
                      <div className="flex items-center justify-between">
                        <span className="text-xs text-gray-500">
                          {pipeline.updatedAt ? `최근 업데이트: ${formatDate(pipeline.updatedAt)}` : '업데이트 정보 없음'}
                        </span>
                        <button className="text-xs font-medium text-purple-600 hover:text-purple-700">
                          편집하기 →
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </>
            )}
          </div>
        )}
      </div>

      {/* Delete Confirmation Modal */}
      {deleteModal.show && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <button
            className="absolute inset-0 bg-gray-900 bg-opacity-20 backdrop-blur-sm transition-opacity"
            onClick={cancelDelete}
            aria-label="Cancel delete"
          />

          <div className="relative z-10 w-full max-w-md rounded-lg bg-white p-6 shadow-xl">
            <h3 className="mb-4 text-lg font-semibold text-gray-900">파이프라인 삭제 확인</h3>

            <p className="mb-6 text-gray-600">
              <span className="font-medium text-gray-900">"{deleteModal.pipelineName}"</span> 파이프라인을 삭제하시겠습니까?
            </p>

            <div className="mb-4 rounded-lg border border-yellow-200 bg-yellow-50 p-4">
              <p className="text-sm text-yellow-800">
                <strong>⚠️ 주의:</strong> 이 작업은 되돌릴 수 없습니다.<br />
                파이프라인과 관련된 모든 실행 기록도 함께 삭제됩니다.
              </p>
            </div>

            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={cancelDelete}
                disabled={isDeleting}
                className="rounded-lg border border-gray-300 px-4 py-2 text-gray-700 hover:bg-gray-50 disabled:opacity-50"
              >
                취소
              </button>
              <button
                type="button"
                onClick={confirmDelete}
                disabled={isDeleting}
                className="flex items-center gap-2 rounded-lg bg-red-600 px-4 py-2 text-white hover:bg-red-700 disabled:opacity-50"
              >
                {isDeleting ? (
                  <>
                    <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                    삭제 중...
                  </>
                ) : (
                  '삭제'
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ProjectPipelinesPage;
