import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  X,
  ChevronLeft,
  ChevronRight,
  CircleAlert,
  ExternalLink,
  Github,
  LoaderCircle,
  GitBranch,
  Lock,
  LockOpen,
  ChevronDown,
  Check
} from 'lucide-react';

// 타입 정의 (API 응답 타입들)
interface Installation {
  id: string;
  account: {
    login: string;
    type: string;
    avatar_url: string;
  };
}

interface Repository {
  id: number;
  name: string;
  full_name: string;
  description?: string;
  private: boolean;
  owner: {
    login: string;
  };
  default_branch?: string;
}

interface Branch {
  name: string;
}

const NewProjectPage: React.FC = () => {
  const navigate = useNavigate();
  const [currentStep, setCurrentStep] = useState(1);
  const [installations, setInstallations] = useState<Installation[]>([]);
  const [selectedInstallation, setSelectedInstallation] = useState<Installation | null>(null);
  const [repositories, setRepositories] = useState<Repository[]>([]);
  const [selectedRepository, setSelectedRepository] = useState<Repository | null>(null);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [selectedBranch, setSelectedBranch] = useState('main');
  const [projectConfig, setProjectConfig] = useState({
    name: '',
    description: ''
  });
  const [validation, setValidation] = useState({
    isNameValid: false,
    nameError: null as string | null,
    isChecking: false
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [isCreating, setIsCreating] = useState(false);
  const [createdProjectId, setCreatedProjectId] = useState<string | null>(null);
  const [hasGithubApp, setHasGithubApp] = useState(false);
  const [isInstallingGitHub, setIsInstallingGitHub] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [justInstalledGitHub, setJustInstalledGitHub] = useState(false);

  // Dropdown states
  const [showInstallationDropdown, setShowInstallationDropdown] = useState(false);
  const [showRepositoryDropdown, setShowRepositoryDropdown] = useState(false);
  const [loadingRepositories, setLoadingRepositories] = useState(false);

  const githubInstallWindowRef = useRef<Window | null>(null);
  const windowCheckIntervalRef = useRef<NodeJS.Timeout | null>(null);

  // 검색된 리포지토리 필터링
  const filteredRepositories = repositories.filter(
    (repo) =>
      repo.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      repo.full_name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  useEffect(() => {
    loadInstallations();
    
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Element;
      
      if (!target.closest('[data-dropdown="installation"]')) {
        setShowInstallationDropdown(false);
      }
      
      if (!target.closest('[data-dropdown="repository"]')) {
        setShowRepositoryDropdown(false);
      }
    };

    document.addEventListener('click', handleClickOutside);

    return () => {
      document.removeEventListener('click', handleClickOutside);
      if (windowCheckIntervalRef.current) {
        clearInterval(windowCheckIntervalRef.current);
      }
      if (githubInstallWindowRef.current && !githubInstallWindowRef.current.closed) {
        githubInstallWindowRef.current.close();
      }
    };
  }, []);

  const loadInstallations = async (afterInstall = false) => {
    try {
      setLoading(true);
      setError('');

      const response = await fetch('/api/github-app/installations');
      const data = await response.json();

      const prevCount = installations.length;

      if (Array.isArray(data)) {
        // 계정별로 가장 최신 Installation만 유지 (중복 제거)
        const uniqueInstallations = new Map<string, Installation>();

        data.forEach((inst: Installation) => {
          const key = `${inst.account.login}-${inst.account.type}`;
          const existing = uniqueInstallations.get(key);

          if (!existing || parseInt(inst.id) > parseInt(existing.id)) {
            uniqueInstallations.set(key, inst);
          }
        });

        const newInstallations = Array.from(uniqueInstallations.values());
        setInstallations(newInstallations);
        setHasGithubApp(newInstallations.length > 0);

        if (afterInstall && newInstallations.length > prevCount) {
          setJustInstalledGitHub(true);
          setTimeout(() => {
            setJustInstalledGitHub(false);
          }, 3000);
        }
      } else {
        setInstallations([]);
        setHasGithubApp(false);
      }
    } catch (err) {
      setError('GitHub App 설치 정보를 불러오는데 실패했습니다');
      console.error('Error loading installations:', err);
      setInstallations([]);
      setHasGithubApp(false);
    }

    setLoading(false);
  };

  const loadRepositoriesForInstallation = async (installationId: string) => {
    try {
      setLoadingRepositories(true);
      setRepositories([]);
      setSelectedRepository(null);

      const response = await fetch(`/api/github-app/installations/${installationId}/repositories`);
      const data = await response.json();

      if (Array.isArray(data)) {
        setRepositories(data);
      } else {
        setRepositories([]);
      }
    } catch (err) {
      setError('리포지토리 목록을 불러오는데 실패했습니다');
      console.error('Error loading repositories:', err);
      setRepositories([]);
    }

    setLoadingRepositories(false);
  };

  const selectInstallation = (installation: Installation) => {
    setSelectedInstallation(installation);
    setShowInstallationDropdown(false);
    loadRepositoriesForInstallation(installation.id);
  };

  const selectRepository = (repository: Repository) => {
    setSelectedRepository(repository);
    setShowRepositoryDropdown(false);
    const name = repository.name.toLowerCase().replace(/[^a-z0-9-]/g, '-');
    setProjectConfig(prev => ({
      ...prev,
      name,
      description: repository.description || ''
    }));
    validateProjectName(name);
    loadBranches(repository);
  };

  const loadBranches = async (repository: Repository) => {
    if (!selectedInstallation) return;

    try {
      const response = await fetch(
        `/api/github-app/installations/${selectedInstallation.id}/repositories/${repository.owner.login}/${repository.name}/branches`
      );
      const data = await response.json();

      if (Array.isArray(data)) {
        setBranches(data);
        setSelectedBranch(repository.default_branch || 'main');
      }
    } catch (err) {
      console.error('Error loading branches:', err);
      setBranches([]);
    }
  };

  const handleInstallGitHub = async () => {
    try {
      setIsInstallingGitHub(true);

      if (githubInstallWindowRef.current && !githubInstallWindowRef.current.closed) {
        githubInstallWindowRef.current.focus();
        return;
      }

      const response = await fetch('/api/github-app/installation-url');
      const data = await response.json();

      if (data.installation_url) {
        const windowFeatures = 'width=800,height=700,scrollbars=yes,resizable=yes,status=yes,location=yes,toolbar=no,menubar=no';
        githubInstallWindowRef.current = window.open(data.installation_url, 'github-app-install', windowFeatures);

        if (githubInstallWindowRef.current) {
          startWindowCheckInterval();
        }
      }
    } catch (err) {
      console.error('Error getting installation URL:', err);
    } finally {
      setIsInstallingGitHub(false);
    }
  };

  const startWindowCheckInterval = () => {
    if (windowCheckIntervalRef.current) {
      clearInterval(windowCheckIntervalRef.current);
    }

    windowCheckIntervalRef.current = setInterval(() => {
      if (!githubInstallWindowRef.current || githubInstallWindowRef.current.closed) {
        if (windowCheckIntervalRef.current) {
          clearInterval(windowCheckIntervalRef.current);
          windowCheckIntervalRef.current = null;
        }
        githubInstallWindowRef.current = null;

        setLoading(true);
        setTimeout(() => {
          loadInstallations(true);
        }, 300);
      }
    }, 500);
  };

  const handleRefreshRepositories = async () => {
    if (selectedInstallation) {
      await loadRepositoriesForInstallation(selectedInstallation.id);
    } else {
      await loadInstallations();
    }
  };

  const validateProjectName = async (name: string) => {
    setValidation(prev => ({ ...prev, isChecking: true }));

    const isValid = name.length >= 3 && name.length <= 50 && /^[a-z0-9-]+$/.test(name);

    if (!isValid) {
      setValidation({
        isNameValid: false,
        nameError: '프로젝트 이름은 3-50자의 소문자, 숫자, 하이픈만 사용 가능합니다.',
        isChecking: false
      });
    } else {
      setValidation({
        isNameValid: true,
        nameError: null,
        isChecking: false
      });
    }
  };

  const createProject = async () => {
    if (!selectedRepository) return;

    setIsCreating(true);
    setError('');

    try {
      const projectData = {
        projectName: projectConfig.name,
        projectDescription: projectConfig.description || undefined,
        githubOwner: selectedRepository.owner.login,
        githubRepositoryName: selectedRepository.name,
        githubRepositoryId: selectedRepository.id.toString(),
        selectedBranch: selectedBranch,
        installationId: selectedInstallation?.id || '',
        flowNodes: [
          {
            blockType: 'os_package',
            groupType: 'prebuild',
            blockId: 'os-package-1',
            onSuccess: 'install-1',
            onFailed: null,
            packageManager: 'apt',
            updatePackageList: true,
            installPackages: ['curl']
          },
          {
            blockType: 'install_module_node',
            groupType: 'build',
            blockId: 'install-1',
            onSuccess: 'test-1',
            onFailed: null,
            packageManager: 'npm',
            cleanInstall: true,
            productionOnly: false
          },
          {
            blockType: 'test_custom',
            groupType: 'test',
            blockId: 'test-1',
            onSuccess: null,
            onFailed: null,
            testCommands: ['npx eslint .']
          }
        ]
      };

      const response = await fetch('/api/projects', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(projectData)
      });

      const newProject = await response.json();
      setCreatedProjectId(newProject.projectId);
      setCurrentStep(3);
    } catch (err) {
      setError('프로젝트 생성에 실패했습니다.');
      console.error('Error creating project:', err);
    } finally {
      setIsCreating(false);
    }
  };

  const handleNext = () => {
    if (currentStep === 2) {
      setCurrentStep(3);
    } else if (currentStep === 1) {
      setCurrentStep(2);
    }
  };

  const handlePrevious = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
    }
  };

  const canProceed = () => {
    switch (currentStep) {
      case 1:
        return selectedRepository !== null && selectedBranch !== '';
      case 2:
        return projectConfig.name.length > 0 && !validation.isChecking && validation.isNameValid;
      case 3:
        return true;
      default:
        return false;
    }
  };

  const goToProject = () => {
    if (createdProjectId) {
      navigate(`/projects/${createdProjectId}/pipelines`);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="mx-auto max-w-4xl px-4 py-8">
        {/* Header */}
        <div className="mb-8 flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">프로젝트 생성 마법사</h1>
            <p className="mt-1 text-gray-600">
              {selectedRepository
                ? `${selectedRepository.owner.login}/${selectedRepository.name} 저장소로 새 프로젝트를 만듭니다`
                : 'GitHub 저장소를 선택하여 새 프로젝트를 만듭니다'}
            </p>
          </div>
          <button
            onClick={() => navigate('/projects')}
            className="rounded-lg p-2 text-gray-400 transition-colors hover:bg-gray-100 hover:text-gray-600"
          >
            <X className="h-6 w-6" />
          </button>
        </div>

        {/* Progress Indicator */}
        <div className="mb-8 flex items-center justify-center">
          <div className="flex items-center space-x-4">
            {[1, 2, 3].map((step) => (
              <div key={step} className="flex items-center">
                <div
                  className={`flex h-10 w-10 items-center justify-center rounded-full font-medium ${
                    currentStep >= step
                      ? 'bg-purple-600 text-white'
                      : 'bg-gray-200 text-gray-600'
                  }`}
                >
                  {step}
                </div>
                {step < 3 && (
                  <div
                    className={`ml-4 h-0.5 w-16 ${
                      currentStep > step ? 'bg-purple-600' : 'bg-gray-200'
                    }`}
                  />
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Content Card */}
        <div className="rounded-lg border border-gray-200 bg-white shadow-sm">
          <div className="p-8">
            {/* Step 1: Repository Selection */}
            {currentStep === 1 && (
              <div>
                <h2 className="mb-6 text-xl font-semibold text-gray-900">저장소 선택</h2>

                {loading ? (
                  <div className="flex flex-col items-center justify-center py-12">
                    <div className="mb-4 h-12 w-12 animate-spin rounded-full border-b-2 border-purple-600" />
                    <p className="text-gray-600">GitHub 저장소를 불러오는 중...</p>
                  </div>
                ) : !hasGithubApp ? (
                  <div className="rounded-lg border border-red-200 bg-red-50 p-4">
                    <div className="flex items-start gap-3">
                      <CircleAlert className="mt-0.5 h-5 w-5 flex-shrink-0 text-red-600" />
                      <div className="flex-1">
                        <p className="text-sm font-medium text-red-900">GitHub App 설치 필요</p>
                        <p className="mt-1 text-sm text-red-700">
                          GitHub 저장소에 접근하려면 GitHub App을 설치해야 합니다.
                        </p>
                        <button
                          onClick={handleInstallGitHub}
                          disabled={isInstallingGitHub}
                          className="mt-3 inline-flex items-center gap-2 rounded-lg bg-red-600 px-3 py-1.5 text-sm font-medium text-white transition-colors hover:bg-red-700 disabled:cursor-not-allowed disabled:bg-red-400"
                        >
                          {isInstallingGitHub ? (
                            <>
                              <LoaderCircle className="h-4 w-4 animate-spin" />
                              설치 중...
                            </>
                          ) : (
                            <>
                              <Github className="h-4 w-4" />
                              GitHub App 설치하기
                              <ExternalLink className="h-3 w-3" />
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  </div>
                ) : (
                  <>
                    {/* GitHub App 설치 성공 알림 */}
                    {justInstalledGitHub && (
                      <div className="mb-6 rounded-lg border border-green-200 bg-green-50 p-4">
                        <div className="flex items-center gap-3">
                          <Check className="h-5 w-5 text-green-600" />
                          <div>
                            <p className="text-sm font-medium text-green-900">GitHub App 설치 완료!</p>
                            <p className="text-sm text-green-700">
                              새로운 계정 또는 저장소가 추가되었습니다.
                            </p>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* GitHub App 관리 */}
                    <div className="mb-6 rounded-lg border border-blue-200 bg-blue-50 p-4">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-sm font-medium text-blue-900">GitHub App 관리</p>
                          <p className="text-sm text-blue-700">
                            새로운 저장소에 접근하거나 권한을 업데이트하세요
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            onClick={handleRefreshRepositories}
                            disabled={loading}
                            className="inline-flex items-center gap-2 rounded-lg bg-blue-100 px-3 py-2 text-sm font-medium text-blue-700 transition-colors hover:bg-blue-200 disabled:cursor-not-allowed disabled:bg-gray-200 disabled:text-gray-500"
                          >
                            {loading ? (
                              <LoaderCircle className="h-4 w-4 animate-spin" />
                            ) : (
                              <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                              </svg>
                            )}
                            새로고침
                          </button>
                          <button
                            onClick={handleInstallGitHub}
                            disabled={isInstallingGitHub}
                            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-gray-400"
                          >
                            {isInstallingGitHub ? (
                              <LoaderCircle className="h-4 w-4 animate-spin" />
                            ) : (
                              <Github className="h-4 w-4" />
                            )}
                            GitHub App 설치/관리
                            <ExternalLink className="h-3 w-3" />
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* Installation Selection */}
                    <div className="mb-6">
                      <label className="mb-2 block text-sm font-medium text-gray-700">
                        GitHub 계정 선택 <span className="text-red-500">*</span>
                      </label>
                      <div className="relative" data-dropdown="installation">
                        <button
                          type="button"
                          onClick={() => setShowInstallationDropdown(!showInstallationDropdown)}
                          className="flex w-full items-center justify-between rounded-lg border border-gray-300 bg-white px-4 py-3 transition-colors hover:border-gray-400 focus:border-transparent focus:ring-2 focus:ring-purple-500 focus:outline-none"
                        >
                          <div className="flex items-center gap-3">
                            {selectedInstallation ? (
                              <>
                                <img
                                  src={selectedInstallation.account.avatar_url}
                                  alt={selectedInstallation.account.login}
                                  className="h-6 w-6 rounded-full"
                                />
                                <span className="font-medium text-gray-900">
                                  {selectedInstallation.account.login}
                                </span>
                                <span className="text-sm text-gray-500">
                                  ({selectedInstallation.account.type})
                                </span>
                              </>
                            ) : (
                              <span className="text-gray-500">계정을 선택하세요</span>
                            )}
                          </div>
                          <ChevronDown className="h-5 w-5 text-gray-400" />
                        </button>

                        {showInstallationDropdown && (
                          <div className="absolute z-50 mt-1 w-full rounded-lg border border-gray-200 bg-white shadow-lg">
                            {installations.map((installation) => (
                              <button
                                key={installation.id}
                                onClick={() => selectInstallation(installation)}
                                className="flex w-full items-center gap-3 px-4 py-3 text-left transition-colors first:rounded-t-lg last:rounded-b-lg hover:bg-gray-50"
                              >
                                <img
                                  src={installation.account.avatar_url}
                                  alt={installation.account.login}
                                  className="h-6 w-6 rounded-full"
                                />
                                <div className="flex-1">
                                  <div className="font-medium text-gray-900">
                                    {installation.account.login}
                                  </div>
                                  <div className="text-sm text-gray-500">{installation.account.type}</div>
                                </div>
                                {selectedInstallation?.id === installation.id && (
                                  <Check className="h-5 w-5 text-purple-600" />
                                )}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Repository Selection */}
                    {selectedInstallation && (
                      <div className="mb-6">
                        <label className="mb-2 block text-sm font-medium text-gray-700">
                          저장소 선택 <span className="text-red-500">*</span>
                        </label>
                        <div className="relative" data-dropdown="repository">
                          <button
                            type="button"
                            onClick={() => setShowRepositoryDropdown(!showRepositoryDropdown)}
                            disabled={loadingRepositories}
                            className="flex w-full items-center justify-between rounded-lg border border-gray-300 bg-white px-4 py-3 transition-colors hover:border-gray-400 focus:border-transparent focus:ring-2 focus:ring-purple-500 focus:outline-none disabled:cursor-not-allowed disabled:bg-gray-50"
                          >
                            <div className="flex items-center gap-3">
                              {loadingRepositories ? (
                                <>
                                  <LoaderCircle className="h-4 w-4 animate-spin text-gray-400" />
                                  <span className="text-gray-500">저장소 불러오는 중...</span>
                                </>
                              ) : selectedRepository ? (
                                <>
                                  <div className="flex h-4 w-4 items-center justify-center">
                                    {selectedRepository.private ? (
                                      <Lock className="h-4 w-4 text-amber-500" />
                                    ) : (
                                      <LockOpen className="h-4 w-4 text-green-500" />
                                    )}
                                  </div>
                                  <span className="font-medium text-gray-900">
                                    {selectedRepository.full_name}
                                  </span>
                                </>
                              ) : (
                                <span className="text-gray-500">저장소를 선택하세요</span>
                              )}
                            </div>
                            <ChevronDown className="h-5 w-5 text-gray-400" />
                          </button>

                          {showRepositoryDropdown && !loadingRepositories && (
                            <div className="absolute z-50 mt-1 max-h-64 w-full overflow-y-auto rounded-lg border border-gray-200 bg-white shadow-lg">
                              {repositories.length === 0 ? (
                                <div className="px-4 py-6 text-center text-gray-500">
                                  접근 가능한 저장소가 없습니다
                                </div>
                              ) : (
                                repositories.map((repository) => (
                                  <button
                                    key={repository.id}
                                    onClick={() => selectRepository(repository)}
                                    className="flex w-full items-center gap-3 px-4 py-3 text-left transition-colors first:rounded-t-lg last:rounded-b-lg hover:bg-gray-50"
                                  >
                                    <div className="flex h-4 w-4 items-center justify-center">
                                      {repository.private ? (
                                        <Lock className="h-4 w-4 text-amber-500" />
                                      ) : (
                                        <LockOpen className="h-4 w-4 text-green-500" />
                                      )}
                                    </div>
                                    <div className="flex-1">
                                      <div className="font-medium text-gray-900">{repository.name}</div>
                                      <div className="text-sm text-gray-500">{repository.full_name}</div>
                                    </div>
                                    {selectedRepository?.id === repository.id && (
                                      <Check className="h-5 w-5 text-purple-600" />
                                    )}
                                  </button>
                                ))
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    )}

                    {selectedRepository && (
                      <div className="mt-6 border-t border-gray-200 pt-6">
                        <label className="mb-2 block text-sm font-medium text-gray-700">
                          브랜치 선택
                        </label>
                        <div className="flex items-center gap-2">
                          <GitBranch className="h-4 w-4 text-gray-400" />
                          <select
                            value={selectedBranch}
                            onChange={(e) => setSelectedBranch(e.target.value)}
                            className="min-w-48 rounded-lg border border-gray-300 px-3 py-2 focus:border-transparent focus:ring-2 focus:ring-purple-500 focus:outline-none"
                          >
                            {branches.length > 0 ? (
                              branches.map((branch) => (
                                <option key={branch.name} value={branch.name}>
                                  {branch.name}
                                  {branch.name === selectedRepository.default_branch && ' (기본)'}
                                </option>
                              ))
                            ) : (
                              <option value={selectedRepository.default_branch || 'main'}>
                                {selectedRepository.default_branch || 'main'} (기본)
                              </option>
                            )}
                          </select>
                        </div>
                      </div>
                    )}
                  </>
                )}
              </div>
            )}

            {/* Step 2: Project Configuration */}
            {currentStep === 2 && (
              <div>
                <h2 className="mb-6 text-xl font-semibold text-gray-900">프로젝트 설정</h2>

                <div className="space-y-6">
                  <div>
                    <label className="mb-2 block text-sm font-medium text-gray-700">
                      프로젝트 이름 <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={projectConfig.name}
                      onChange={(e) => {
                        setProjectConfig(prev => ({ ...prev, name: e.target.value }));
                        validateProjectName(e.target.value);
                      }}
                      placeholder="my-awesome-project"
                      className={`w-full rounded-lg border px-4 py-2 focus:border-transparent focus:ring-2 focus:ring-purple-500 focus:outline-none ${
                        validation.nameError ? 'border-red-500' : 'border-gray-300'
                      }`}
                    />
                    {validation.isChecking ? (
                      <p className="mt-1 text-sm text-gray-500">검증 중...</p>
                    ) : validation.nameError ? (
                      <p className="mt-1 text-sm text-red-600">{validation.nameError}</p>
                    ) : validation.isNameValid ? (
                      <p className="mt-1 text-sm text-green-600">사용 가능한 이름입니다.</p>
                    ) : null}
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-medium text-gray-700">
                      프로젝트 설명
                    </label>
                    <textarea
                      value={projectConfig.description}
                      onChange={(e) => setProjectConfig(prev => ({ ...prev, description: e.target.value }))}
                      placeholder="프로젝트에 대한 간단한 설명을 입력하세요"
                      rows={3}
                      className="w-full resize-none rounded-lg border border-gray-300 px-4 py-2 focus:border-transparent focus:ring-2 focus:ring-purple-500 focus:outline-none"
                    />
                  </div>

                  {selectedRepository && (
                    <div className="rounded-lg bg-gray-50 p-4">
                      <h3 className="mb-3 text-sm font-medium text-gray-900">저장소 정보</h3>
                      <div className="space-y-2 text-sm">
                        <div className="flex justify-between">
                          <span className="text-gray-600">저장소:</span>
                          <span className="font-medium">
                            {selectedRepository.owner.login}/{selectedRepository.name}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-600">브랜치:</span>
                          <span className="font-medium">{selectedBranch}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-600">공개 여부:</span>
                          <span className="font-medium">
                            {selectedRepository.private ? '비공개' : '공개'}
                          </span>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Step 3: Summary and Create */}
            {currentStep === 3 && (
              <div>
                {createdProjectId ? (
                  <div className="py-12 text-center">
                    <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-green-100">
                      <svg className="h-8 w-8 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7" />
                      </svg>
                    </div>
                    <h3 className="mb-2 text-xl font-semibold text-gray-900">프로젝트가 생성되었습니다!</h3>
                    <p className="mb-6 text-gray-600">
                      <strong>{projectConfig.name}</strong> 프로젝트가 성공적으로 생성되었습니다.
                    </p>
                    <button
                      onClick={goToProject}
                      className="rounded-lg bg-purple-600 px-6 py-3 font-medium text-white transition-colors hover:bg-purple-700"
                    >
                      프로젝트로 이동
                    </button>
                  </div>
                ) : (
                  <div>
                    <h2 className="mb-6 text-xl font-semibold text-gray-900">프로젝트 생성 확인</h2>

                    {error && (
                      <div className="mb-6 rounded-lg border border-red-200 bg-red-50 p-4">
                        <p className="text-sm text-red-600">{error}</p>
                      </div>
                    )}

                    <div className="rounded-lg bg-gray-50 p-6">
                      <h3 className="mb-4 text-lg font-medium text-gray-900">프로젝트 요약</h3>
                      <div className="space-y-3">
                        <div className="flex justify-between">
                          <span className="text-gray-600">프로젝트 이름:</span>
                          <span className="font-medium">{projectConfig.name}</span>
                        </div>
                        {projectConfig.description && (
                          <div className="flex justify-between">
                            <span className="text-gray-600">설명:</span>
                            <span className="font-medium">{projectConfig.description}</span>
                          </div>
                        )}
                        {selectedRepository && (
                          <>
                            <div className="flex justify-between">
                              <span className="text-gray-600">저장소:</span>
                              <span className="font-medium">
                                {selectedRepository.owner.login}/{selectedRepository.name}
                              </span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-gray-600">브랜치:</span>
                              <span className="font-medium">{selectedBranch}</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-gray-600">공개 여부:</span>
                              <span className="font-medium">
                                {selectedRepository.private ? '비공개' : '공개'}
                              </span>
                            </div>
                          </>
                        )}
                      </div>
                    </div>

                    <div className="mt-6 text-center">
                      <button
                        onClick={createProject}
                        disabled={isCreating}
                        className="rounded-lg bg-purple-600 px-8 py-3 font-medium text-white transition-colors hover:bg-purple-700 disabled:cursor-not-allowed disabled:bg-gray-400"
                      >
                        {isCreating ? (
                          <div className="flex items-center gap-2">
                            <LoaderCircle className="h-4 w-4 animate-spin" />
                            프로젝트 생성 중...
                          </div>
                        ) : (
                          '프로젝트 생성하기'
                        )}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Footer Navigation */}
          {!createdProjectId && (
            <div className="flex items-center justify-between border-t border-gray-200 bg-gray-50 px-8 py-4">
              <button
                onClick={handlePrevious}
                disabled={currentStep === 1}
                className={`flex items-center gap-2 rounded-lg px-4 py-2 transition-colors ${
                  currentStep === 1
                    ? 'cursor-not-allowed text-gray-400'
                    : 'text-gray-600 hover:bg-gray-200 hover:text-gray-800'
                }`}
              >
                <ChevronLeft className="h-4 w-4" />
                이전
              </button>

              <div className="text-sm text-gray-500">
                {currentStep} / 3 단계
              </div>

              {currentStep < 3 ? (
                <button
                  onClick={handleNext}
                  disabled={!canProceed()}
                  className={`flex items-center gap-2 rounded-lg px-6 py-2 font-medium transition-colors ${
                    canProceed()
                      ? 'bg-purple-600 text-white hover:bg-purple-700'
                      : 'cursor-not-allowed bg-gray-300 text-gray-500'
                  }`}
                >
                  다음
                  <ChevronRight className="h-4 w-4" />
                </button>
              ) : (
                <div className="w-24" />
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default NewProjectPage;
