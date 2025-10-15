import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Plus,
  Search,
  Filter,
  Calendar,
  GitBranch,
  FileText,
  Trash2,
  Check,
  X
} from 'lucide-react';
import { useProjects } from '../lib/hooks/useApi';
import { useToast } from '../lib/contexts/ToastContext';

interface Project {
  projectId: string;
  projectName: string;
  projectDescription?: string;
  githubOwner?: string;
  githubRepositoryName?: string;
  selectedBranch?: string;
  createdAt?: string;
  updatedAt?: string;
}

interface DeleteModal {
  show: boolean;
  projectId: string;
  projectName: string;
}

interface EditingField {
  id: string;
  field: 'name' | 'description';
}

const ProjectsPage: React.FC = () => {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const { loading, error, getProjects, updateProject, deleteProject } = useProjects();
  const [projects, setProjects] = useState<Project[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [deleteModal, setDeleteModal] = useState<DeleteModal>({
    show: false,
    projectId: '',
    projectName: ''
  });
  const [isDeleting, setIsDeleting] = useState(false);
  const [editingProjectName, setEditingProjectName] = useState<{ id: string; value: string } | null>(null);
  const [editingProjectDescription, setEditingProjectDescription] = useState<{ id: string; value: string } | null>(null);
  const [savingProjectField, setSavingProjectField] = useState<EditingField | null>(null);
  
  const projectNameInputRef = useRef<HTMLInputElement>(null);
  const projectDescriptionRef = useRef<HTMLTextAreaElement>(null);

  // 검색 필터링
  const filteredProjects = projects.filter(
    (project) =>
      project.projectName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (project.projectDescription &&
        project.projectDescription.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  useEffect(() => {
    loadProjects();
  }, []);

  const loadProjects = async () => {
    try {
      const data = await getProjects();
      setProjects([...data]);
    } catch (err) {
      console.error('Error loading projects:', err);
      showToast({ type: 'error', message: '프로젝트를 불러오는데 실패했습니다.' });
    }
  };

  const handleCreateProject = () => {
    navigate('/projects/new');
  };

  const handleProjectClick = (projectId: string) => {
    navigate(`/projects/${projectId}/pipelines`);
  };

  const handleProjectLogsClick = (projectId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    navigate(`/projects/${projectId}/logs`);
  };

  const handleEditProjectName = (project: Project, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditingProjectDescription(null);
    setEditingProjectName({
      id: project.projectId,
      value: project.projectName || ''
    });
    setTimeout(() => {
      projectNameInputRef.current?.focus();
      projectNameInputRef.current?.select();
    }, 0);
  };

  const handleEditProjectDescription = (project: Project, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditingProjectName(null);
    setEditingProjectDescription({
      id: project.projectId,
      value: project.projectDescription || ''
    });
    setTimeout(() => {
      projectDescriptionRef.current?.focus();
    }, 0);
  };

  const cancelProjectNameEdit = () => {
    setEditingProjectName(null);
  };

  const cancelProjectDescriptionEdit = () => {
    setEditingProjectDescription(null);
  };

  const saveProjectName = async (project: Project) => {
    if (!editingProjectName || editingProjectName.id !== project.projectId) return;
    const trimmed = editingProjectName.value.trim();
    const current = project.projectName || '';

    if (trimmed === current.trim()) {
      cancelProjectNameEdit();
      return;
    }

    setSavingProjectField({ id: project.projectId, field: 'name' });
    try {
      const response = await fetch(`/api/projects/${project.projectId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ projectName: trimmed })
      });
      const updated = await response.json();
      
      setProjects(prev => prev.map(p =>
        p.projectId === project.projectId ? { ...p, ...updated } : p
      ));
    } catch (error) {
      console.error('프로젝트 이름 업데이트 실패:', error);
    } finally {
      setSavingProjectField(null);
      cancelProjectNameEdit();
    }
  };

  const saveProjectDescription = async (project: Project) => {
    if (!editingProjectDescription || editingProjectDescription.id !== project.projectId) return;
    const trimmed = editingProjectDescription.value.trim();
    const current = project.projectDescription || '';

    if (trimmed === current.trim()) {
      cancelProjectDescriptionEdit();
      return;
    }

    setSavingProjectField({ id: project.projectId, field: 'description' });
    try {
      const response = await fetch(`/api/projects/${project.projectId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ projectDescription: trimmed })
      });
      const updated = await response.json();
      
      setProjects(prev => prev.map(p =>
        p.projectId === project.projectId ? { ...p, ...updated } : p
      ));
    } catch (error) {
      console.error('프로젝트 설명 업데이트 실패:', error);
    } finally {
      setSavingProjectField(null);
      cancelProjectDescriptionEdit();
    }
  };

  const onProjectNameKeydown = (event: React.KeyboardEvent, project: Project) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      saveProjectName(project);
    } else if (event.key === 'Escape') {
      event.preventDefault();
      cancelProjectNameEdit();
    }
  };

  const onProjectDescriptionKeydown = (event: React.KeyboardEvent, project: Project) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      cancelProjectDescriptionEdit();
    } else if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) {
      event.preventDefault();
      saveProjectDescription(project);
    }
  };

  const formatDate = (dateString: string) => {
    try {
      const date = new Date(dateString);
      if (isNaN(date.getTime())) {
        return '날짜 없음';
      }
      return date.toLocaleDateString('ko-KR', {
        year: 'numeric',
        month: 'long',
        day: 'numeric'
      });
    } catch {
      return '날짜 없음';
    }
  };

  const showDeleteConfirm = (projectId: string, projectName: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setDeleteModal({
      show: true,
      projectId,
      projectName
    });
  };

  const cancelDelete = () => {
    setDeleteModal({
      show: false,
      projectId: '',
      projectName: ''
    });
  };

  const confirmDelete = async () => {
    if (!deleteModal.projectId) return;

    setIsDeleting(true);
    setError('');

    try {
      await fetch(`/api/projects/${deleteModal.projectId}`, {
        method: 'DELETE'
      });

      setProjects(prev => prev.filter(p => p.projectId !== deleteModal.projectId));
      cancelDelete();
    } catch (err) {
      console.error('Error deleting project:', err);
      setError('프로젝트 삭제에 실패했습니다.');
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="container mx-auto px-4 py-8">
        {/* Project Header */}
        <div className="mb-8 flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">프로젝트</h1>
            <p className="mt-1 text-gray-600">CI/CD 파이프라인을 관리하고 배포를 모니터링합니다</p>
          </div>

          <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
            <div className="relative">
              <Search className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                placeholder="프로젝트 검색..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full rounded-lg border border-gray-300 py-2 pr-4 pl-10 focus:border-transparent focus:ring-2 focus:ring-purple-500 focus:outline-none sm:w-64"
              />
            </div>

            <button className="flex items-center gap-2 rounded-lg border border-gray-300 px-4 py-2 transition-colors hover:bg-gray-50">
              <Filter className="h-4 w-4" />
              <span>필터</span>
            </button>

            <button
              onClick={handleCreateProject}
              className="flex cursor-pointer items-center gap-2 rounded-lg bg-purple-600 px-4 py-2 text-white transition-colors hover:bg-purple-700"
            >
              <Plus className="h-4 w-4" />
              <span>프로젝트 생성</span>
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
              onClick={loadProjects}
              className="rounded-lg bg-purple-600 px-6 py-3 font-medium text-white transition-colors hover:bg-purple-700"
            >
              다시 시도
            </button>
          </div>
        ) : (
          /* Project Cards (Empty State + Grid) */
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {/* Empty State Card */}
            {projects.length === 0 ? (
              <div className="col-span-full">
                <div className="py-16 text-center">
                  <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-gray-100">
                    <Plus className="h-8 w-8 text-gray-400" />
                  </div>
                  <h3 className="mb-2 text-lg font-semibold text-gray-900">프로젝트가 없습니다</h3>
                  <p className="mb-6 text-gray-600">
                    첫 번째 프로젝트를 생성하여 CI/CD 파이프라인을 구축해보세요
                  </p>
                  <button
                    onClick={handleCreateProject}
                    className="cursor-pointer rounded-lg bg-purple-600 px-6 py-3 font-medium text-white transition-colors hover:bg-purple-700"
                  >
                    프로젝트 생성하기
                  </button>
                </div>
              </div>
            ) : (
              <>
                {/* Create New Project Card */}
                <button
                  type="button"
                  onClick={handleCreateProject}
                  className="group flex min-h-[200px] w-full cursor-pointer items-center justify-center rounded-lg border-2 border-dashed border-gray-300 bg-white p-6 shadow-sm transition-all hover:border-purple-400 hover:shadow-md focus:border-purple-500 focus:ring-2 focus:ring-purple-500 focus:ring-offset-2 focus:outline-none"
                >
                  <div className="text-center">
                    <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-lg bg-purple-100 transition-colors group-hover:bg-purple-200">
                      <Plus className="h-6 w-6 text-purple-600" />
                    </div>
                    <h3 className="mb-2 text-lg font-medium text-gray-900">새 프로젝트 생성</h3>
                    <p className="text-sm text-gray-600">
                      GitHub 저장소를 연결하여<br />새로운 프로젝트를 시작하세요
                    </p>
                  </div>
                </button>

                {/* Existing Project Cards */}
                {filteredProjects.map((project) => (
                  <div
                    key={project.projectId}
                    className="group relative cursor-pointer rounded-lg border border-gray-200 bg-white p-6 shadow-sm transition-all duration-200 hover:-translate-y-1 hover:border-purple-200 hover:shadow-lg"
                    role="button"
                    tabIndex={0}
                    onClick={() => handleProjectClick(project.projectId)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        handleProjectClick(project.projectId);
                      }
                    }}
                    aria-label={`${project.projectName} 프로젝트로 이동`}
                  >
                    <div className="mb-4 flex items-start justify-between gap-4">
                      <div className="flex-1">
                        {editingProjectName?.id === project.projectId ? (
                          <div className="flex items-center gap-2">
                            <input
                              ref={projectNameInputRef}
                              value={editingProjectName.value}
                              onChange={(e) => setEditingProjectName(prev => prev ? { ...prev, value: e.target.value } : null)}
                              type="text"
                              className="flex-1 rounded-lg border border-purple-200 bg-white px-3 py-2 text-sm focus:border-purple-400 focus:ring-2 focus:ring-purple-500 focus:outline-none"
                              placeholder="프로젝트 이름"
                              onClick={(event) => event.stopPropagation()}
                              onKeyDown={(event) => onProjectNameKeydown(event, project)}
                            />
                            <button
                              type="button"
                              className="cursor-pointer rounded-lg bg-purple-600 p-2 text-white transition-colors hover:bg-purple-700 disabled:opacity-50"
                              onClick={(event) => {
                                event.stopPropagation();
                                saveProjectName(project);
                              }}
                              disabled={savingProjectField?.id === project.projectId && savingProjectField.field === 'name'}
                              aria-label="프로젝트 이름 저장"
                            >
                              <Check className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              className="cursor-pointer rounded-lg border border-gray-300 p-2 text-gray-500 transition-colors hover:bg-gray-100"
                              onClick={(event) => {
                                event.stopPropagation();
                                cancelProjectNameEdit();
                              }}
                              aria-label="프로젝트 이름 편집 취소"
                            >
                              <X className="h-4 w-4" />
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            className="cursor-pointer bg-transparent p-0 text-left text-lg font-semibold text-gray-900 transition-colors hover:text-purple-600 hover:underline focus:outline-none"
                            onClick={(e) => handleEditProjectName(project, e)}
                            aria-label="프로젝트 이름 편집"
                          >
                            {project.projectName}
                          </button>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={(e) => handleProjectLogsClick(project.projectId, e)}
                          className="rounded p-1 transition-colors hover:bg-blue-50"
                          title="로그 보기"
                          aria-label="로그 보기"
                        >
                          <FileText className="h-4 w-4 cursor-pointer text-blue-500" />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => showDeleteConfirm(project.projectId, project.projectName, e)}
                          className="rounded p-1 transition-colors hover:bg-red-50"
                          title="프로젝트 삭제"
                        >
                          <Trash2 className="h-4 w-4 cursor-pointer text-red-500" />
                        </button>
                      </div>
                    </div>

                    <div className="mb-4 text-sm text-gray-600">
                      {editingProjectDescription?.id === project.projectId ? (
                        <div className="space-y-2">
                          <textarea
                            ref={projectDescriptionRef}
                            value={editingProjectDescription.value}
                            onChange={(e) => setEditingProjectDescription(prev => prev ? { ...prev, value: e.target.value } : null)}
                            rows={3}
                            className="w-full resize-none rounded-lg border border-purple-200 bg-white px-3 py-2 text-sm focus:border-purple-400 focus:ring-2 focus:ring-purple-500 focus:outline-none"
                            placeholder="프로젝트 설명"
                            onClick={(event) => event.stopPropagation()}
                            onKeyDown={(event) => onProjectDescriptionKeydown(event, project)}
                          />
                          <div className="flex justify-end gap-2">
                            <button
                              type="button"
                              className="cursor-pointer rounded-lg bg-purple-600 px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-purple-700 disabled:opacity-50"
                              onClick={(event) => {
                                event.stopPropagation();
                                saveProjectDescription(project);
                              }}
                              disabled={savingProjectField?.id === project.projectId && savingProjectField.field === 'description'}
                            >
                              <Check className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              className="cursor-pointer rounded-lg border border-gray-300 px-3 py-1.5 text-xs font-medium text-gray-600 transition-colors hover:bg-gray-100"
                              onClick={(event) => {
                                event.stopPropagation();
                                cancelProjectDescriptionEdit();
                              }}
                            >
                              <X className="h-4 w-4" />
                            </button>
                          </div>
                        </div>
                      ) : project.projectDescription && project.projectDescription.trim() !== '' ? (
                        <button
                          type="button"
                          className="line-clamp-2 w-full cursor-pointer bg-transparent p-0 text-left transition-colors hover:text-purple-500 hover:underline focus:outline-none"
                          onClick={(e) => handleEditProjectDescription(project, e)}
                          aria-label="프로젝트 설명 편집"
                        >
                          {project.projectDescription}
                        </button>
                      ) : (
                        <button
                          type="button"
                          className="cursor-pointer bg-transparent p-0 text-left text-gray-400 italic transition-colors hover:text-purple-500 hover:underline focus:outline-none"
                          onClick={(e) => handleEditProjectDescription(project, e)}
                          aria-label="프로젝트 설명 편집"
                        >
                          설명이 없습니다
                        </button>
                      )}
                    </div>

                    <div className="space-y-2 text-sm">
                      {project.githubRepositoryName && (
                        <div className="flex items-center gap-2 text-gray-600">
                          <GitBranch className="h-4 w-4" />
                          <span>
                            {project.githubOwner}/{project.githubRepositoryName}
                          </span>
                        </div>
                      )}

                      {project.selectedBranch && (
                        <div className="flex items-center gap-2 text-gray-600">
                          <GitBranch className="h-4 w-4" />
                          <span>브랜치: {project.selectedBranch}</span>
                        </div>
                      )}

                      {project.createdAt && (
                        <div className="flex items-center gap-2 text-gray-500">
                          <Calendar className="h-4 w-4" />
                          <span>{formatDate(project.createdAt)}</span>
                        </div>
                      )}
                    </div>

                    <div className="mt-4 border-t border-gray-100 pt-4">
                      <div className="flex items-center justify-between">
                        <span className="text-xs text-gray-500">
                          {project.updatedAt ? `최근 업데이트: ${formatDate(project.updatedAt)}` : '업데이트 정보 없음'}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleProjectClick(project.projectId)}
                          className="cursor-pointer text-xs font-medium text-purple-600 hover:text-purple-700 focus:ring-2 focus:ring-purple-500 focus:ring-offset-2 focus:outline-none"
                        >
                          파이프라인 이동 →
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
          {/* Backdrop with glass effect */}
          <button
            className="absolute inset-0 bg-gray-900 bg-opacity-20 backdrop-blur-sm transition-opacity"
            onClick={cancelDelete}
            aria-label="Cancel delete"
          />

          {/* Modal Content */}
          <div className="relative z-10 w-full max-w-md rounded-lg bg-white p-6 shadow-xl">
            <h3 className="mb-4 text-lg font-semibold text-gray-900">프로젝트 삭제 확인</h3>

            <p className="mb-6 text-gray-600">
              <span className="font-medium text-gray-900">"{deleteModal.projectName}"</span> 프로젝트를 삭제하시겠습니까?
            </p>

            <div className="mb-4 rounded-lg border border-yellow-200 bg-yellow-50 p-4">
              <p className="text-sm text-yellow-800">
                <strong>⚠️ 주의:</strong> 이 작업은 되돌릴 수 없습니다.<br />프로젝트와 관련된 모든
                파이프라인도 함께 삭제됩니다.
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

export default ProjectsPage;
