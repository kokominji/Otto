import React, { useState } from 'react';

// Flow 노드 타입 정의 (실제 구현에서는 types 파일에서 가져와야 함)
enum CICDBlockType {
  OS_PACKAGE = 'os_package',
  NODE_VERSION = 'node_version',
  ENVIRONMENT_SETUP = 'environment_setup',
  INSTALL_MODULE_NODE = 'install_module_node',
  BUILD_WEBPACK = 'build_webpack',
  BUILD_VITE = 'build_vite',
  BUILD_CUSTOM = 'build_custom',
  TEST_JEST = 'test_jest',
  TEST_MOCHA = 'test_mocha',
  TEST_VITEST = 'test_vitest',
  TEST_CUSTOM = 'test_custom',
  DEPLOY = 'deploy',
  NOTIFICATION_SLACK = 'notification_slack',
  NOTIFICATION_EMAIL = 'notification_email',
  CUSTOM_COMMAND = 'custom_command'
}

enum CICDBlockGroup {
  START = 'start',
  PREBUILD = 'prebuild',
  BUILD = 'build',
  TEST = 'test',
  DEPLOY = 'deploy',
  NOTIFICATION = 'notification',
  UTILITY = 'utility'
}

interface FlowSidebarProps {
  onAddNode: (blockType: CICDBlockType, position: { x: number; y: number }) => void;
}

const CICD_GROUP_COLORS = {
  [CICDBlockGroup.START]: { colorClass: 'bg-gray-500', bgClass: 'bg-gray-50' },
  [CICDBlockGroup.PREBUILD]: { colorClass: 'bg-blue-500', bgClass: 'bg-blue-50' },
  [CICDBlockGroup.BUILD]: { colorClass: 'bg-green-500', bgClass: 'bg-green-50' },
  [CICDBlockGroup.TEST]: { colorClass: 'bg-purple-500', bgClass: 'bg-purple-50' },
  [CICDBlockGroup.DEPLOY]: { colorClass: 'bg-orange-500', bgClass: 'bg-orange-50' },
  [CICDBlockGroup.NOTIFICATION]: { colorClass: 'bg-red-500', bgClass: 'bg-red-50' },
  [CICDBlockGroup.UTILITY]: { colorClass: 'bg-gray-600', bgClass: 'bg-gray-50' }
};

const CICD_BLOCK_CONFIGS = {
  [CICDBlockType.OS_PACKAGE]: { name: 'OS 패키지', description: '시스템 패키지 설치', icon: null },
  [CICDBlockType.NODE_VERSION]: { name: 'Node.js 버전', description: 'Node.js 버전 설정', icon: null },
  [CICDBlockType.ENVIRONMENT_SETUP]: { name: '환경 설정', description: '환경변수 설정', icon: null },
  [CICDBlockType.INSTALL_MODULE_NODE]: { name: '의존성 설치', description: 'npm/yarn 패키지 설치', icon: null },
  [CICDBlockType.BUILD_WEBPACK]: { name: 'Webpack 빌드', description: 'Webpack 번들링', icon: null },
  [CICDBlockType.BUILD_VITE]: { name: 'Vite 빌드', description: 'Vite 번들링', icon: null },
  [CICDBlockType.BUILD_CUSTOM]: { name: '커스텀 빌드', description: '사용자 정의 빌드', icon: null },
  [CICDBlockType.TEST_JEST]: { name: 'Jest 테스트', description: 'Jest 테스트 실행', icon: null },
  [CICDBlockType.TEST_MOCHA]: { name: 'Mocha 테스트', description: 'Mocha 테스트 실행', icon: null },
  [CICDBlockType.TEST_VITEST]: { name: 'Vitest 테스트', description: 'Vitest 테스트 실행', icon: null },
  [CICDBlockType.TEST_CUSTOM]: { name: '커스텀 테스트', description: '사용자 정의 테스트', icon: null },
  [CICDBlockType.DEPLOY]: { name: '배포', description: '애플리케이션 배포', icon: null },
  [CICDBlockType.NOTIFICATION_SLACK]: { name: 'Slack 알림', description: 'Slack 메시지 전송', icon: null },
  [CICDBlockType.NOTIFICATION_EMAIL]: { name: '이메일 알림', description: '이메일 전송', icon: null },
  [CICDBlockType.CUSTOM_COMMAND]: { name: '커스텀 명령어', description: '사용자 정의 명령어 실행', icon: null }
};

const FlowSidebar: React.FC<FlowSidebarProps> = ({ onAddNode }) => {
  const [isDragging, setIsDragging] = useState(false);
  const [dragBlockType, setDragBlockType] = useState<CICDBlockType | null>(null);

  // 그룹별 블록 분류
  const blocksByGroup: Record<CICDBlockGroup, CICDBlockType[]> = {
    [CICDBlockGroup.START]: [],
    [CICDBlockGroup.PREBUILD]: [
      CICDBlockType.OS_PACKAGE,
      CICDBlockType.NODE_VERSION,
      CICDBlockType.ENVIRONMENT_SETUP
    ],
    [CICDBlockGroup.BUILD]: [
      CICDBlockType.INSTALL_MODULE_NODE,
      CICDBlockType.BUILD_WEBPACK,
      CICDBlockType.BUILD_VITE,
      CICDBlockType.BUILD_CUSTOM
    ],
    [CICDBlockGroup.TEST]: [
      CICDBlockType.TEST_JEST,
      CICDBlockType.TEST_MOCHA,
      CICDBlockType.TEST_VITEST,
      CICDBlockType.TEST_CUSTOM
    ],
    [CICDBlockGroup.DEPLOY]: [CICDBlockType.DEPLOY],
    [CICDBlockGroup.NOTIFICATION]: [
      CICDBlockType.NOTIFICATION_SLACK,
      CICDBlockType.NOTIFICATION_EMAIL
    ],
    [CICDBlockGroup.UTILITY]: [CICDBlockType.CUSTOM_COMMAND]
  };

  // 그룹 표시 순서
  const groupOrder = [
    CICDBlockGroup.PREBUILD,
    CICDBlockGroup.BUILD,
    CICDBlockGroup.TEST,
    CICDBlockGroup.DEPLOY,
    CICDBlockGroup.NOTIFICATION,
    CICDBlockGroup.UTILITY
  ];

  // 그룹 한글 이름
  const groupNames: Record<CICDBlockGroup, string> = {
    [CICDBlockGroup.START]: '시작',
    [CICDBlockGroup.PREBUILD]: '사전 빌드',
    [CICDBlockGroup.BUILD]: '빌드',
    [CICDBlockGroup.TEST]: '테스트',
    [CICDBlockGroup.DEPLOY]: '배포',
    [CICDBlockGroup.NOTIFICATION]: '알림',
    [CICDBlockGroup.UTILITY]: '유틸리티'
  };

  const handleDragStart = (event: React.DragEvent, blockType: CICDBlockType) => {
    setIsDragging(true);
    setDragBlockType(blockType);
    event.dataTransfer.effectAllowed = 'copy';
    event.dataTransfer.setData('application/reactflow', blockType);
    event.dataTransfer.setData('text/plain', blockType);
  };

  const handleDragEnd = () => {
    setIsDragging(false);
    setDragBlockType(null);
  };

  const handleClick = (blockType: CICDBlockType) => {
    // 클릭 시 중앙 위치에 노드 추가할 수도 있음
    if (isDragging) return;
    
    // 여기서는 드래그만 사용하고 클릭 핸들러는 비활성화
    // const position = { x: 400, y: 200 };
    // onAddNode(blockType, position);
  };

  const handleKeyDown = (event: React.KeyboardEvent, blockType: CICDBlockType) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      handleClick(blockType);
    }
  };

  return (
    <div className="flex h-full w-80 flex-col overflow-hidden border-r border-gray-200 bg-white">
      {/* 헤더 */}
      <div className="border-b border-gray-200 p-4">
        <h2 className="text-lg font-semibold text-gray-900">블록 팔레트</h2>
        <p className="mt-1 text-sm text-gray-600">드래그하거나 클릭해서 블록을 추가하세요</p>
      </div>

      {/* 블록 목록 */}
      <div className="flex-1 space-y-6 overflow-y-auto p-4">
        {groupOrder.map((group) => {
          const groupColor = CICD_GROUP_COLORS[group];
          const blocks = blocksByGroup[group];

          if (blocks.length === 0) return null;

          return (
            <div key={group} className="space-y-3">
              {/* 그룹 헤더 */}
              <div className="flex items-center gap-2">
                <div className={`h-3 w-3 rounded ${groupColor.colorClass}`}></div>
                <h3 className="text-sm font-medium text-gray-900">
                  {groupNames[group]}
                </h3>
              </div>

              {/* 블록 목록 */}
              <div className="space-y-2">
                {blocks.map((blockType) => {
                  const config = CICD_BLOCK_CONFIGS[blockType];
                  const isActive = isDragging && dragBlockType === blockType;

                  return (
                    <div
                      key={blockType}
                      role="button"
                      tabIndex={0}
                      draggable
                      onDragStart={(e) => handleDragStart(e, blockType)}
                      onDragEnd={handleDragEnd}
                      onClick={() => handleClick(blockType)}
                      onKeyDown={(e) => handleKeyDown(e, blockType)}
                      className={`flex cursor-grab items-center gap-3 rounded-lg border border-gray-200 p-3 transition-all hover:border-gray-300 hover:shadow-sm active:cursor-grabbing ${groupColor.bgClass} hover:bg-white ${
                        isActive ? 'opacity-50' : ''
                      }`}
                    >
                      <div
                        className={`h-8 w-8 flex-shrink-0 ${groupColor.colorClass} flex items-center justify-center rounded-lg text-white`}
                      >
                        {config.icon ? (
                          <config.icon className="h-5 w-5" />
                        ) : (
                          <div className="text-xs font-bold">
                            {config.name.charAt(0)}
                          </div>
                        )}
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="text-sm font-medium text-gray-900">
                          {config.name}
                        </div>
                        <div className="text-xs text-gray-600">
                          {config.description}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default FlowSidebar;
