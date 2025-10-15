import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  RotateCcw,
  Play,
  LoaderCircle,
  Save,
  ArrowLeft,
  FileText,
  ExternalLink,
  QrCode
} from 'lucide-react';
import { ReactFlowProvider, Node, Edge, Connection, useReactFlow } from '@xyflow/react';
import '@xyflow/react/dist/style.css';

import FlowCanvas from '../components/FlowCanvas';
import FlowSidebar from '../components/FlowSidebar';
import BuildStatus from '../components/BuildStatus';
import { usePipelines } from '../lib/hooks/useApi';
import { useToast } from '../lib/contexts/ToastContext';

interface PipelineDetailPageProps {}

const PipelineDetailInner: React.FC<PipelineDetailPageProps> = () => {
  const { project_id, pipeline_id } = useParams<{ project_id: string; pipeline_id: string }>();
  const navigate = useNavigate();
  const { showToast } = useToast();
  
  const { getPipeline, updatePipeline, executePipeline, loading, error } = usePipelines(project_id!);
  
  const [pipeline, setPipeline] = useState<any>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [isRunning, setIsRunning] = useState(false);
  const [isExecuting, setIsExecuting] = useState(false);
  
  const [nodes, setNodes] = useState<Node[]>([]);
  const [edges, setEdges] = useState<Edge[]>([]);
  const [initialized, setInitialized] = useState(false);
  
  const [buildInfo, setBuildInfo] = useState<{
    buildId?: string;
    buildNumber?: string;
    imageTag?: string;
    ecrImageUri?: string;
  } | null>(null);
  
  const [buildStatus, setBuildStatus] = useState<{
    buildStatus?: string;
    currentPhase?: string;
    startTime?: string;
    endTime?: string;
    logs?: { groupName?: string; streamName?: string };
  } | null>(null);

  const flowInstanceRef = useRef<any>(null);
  const statusPollingIntervalRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    loadPipeline();
    initializeFlow();
    return () => {
      if (statusPollingIntervalRef.current) {
        clearInterval(statusPollingIntervalRef.current);
      }
    };
  }, []);

  const loadPipeline = async () => {
    if (!pipeline_id) return;
    
    try {
      const pipelineData = await getPipeline(pipeline_id);
      setPipeline(pipelineData);
      
      // Flow 노드와 엣지 초기화
      if (pipelineData?.flowNodes) {
        const flowNodes = pipelineData.flowNodes.map((node: any, index: number) => ({
          id: node.blockId || `node-${index}`,
          type: 'default',
          position: { x: 100 + index * 200, y: 100 },
          data: {
            label: node.blockType,
            ...node
          }
        }));
        setNodes(flowNodes);
      }
    } catch (err) {
      console.error('Error loading pipeline:', err);
      showToast({ type: 'error', message: '파이프라인을 불러오는데 실패했습니다.' });
    }
  };

  const initializeFlow = () => {
    if (!initialized) {
      setInitialized(true);
    }
  };

  const handleFlowInit = useCallback(() => {
    // Flow 인스턴스 초기화
  }, []);

  const handleDragOver = useCallback((event: React.DragEvent) => {
    event.preventDefault();
    event.dataTransfer.dropEffect = 'copy';
  }, []);

  const handleAddNode = useCallback((blockType: string, position: { x: number; y: number }) => {
    const newNode: Node = {
      id: `${blockType}-${Date.now()}`,
      type: 'default',
      position,
      data: {
        label: blockType,
        blockType
      }
    };
    
    setNodes(prev => [...prev, newNode]);
  }, []);

  const onConnect = useCallback((connection: Connection) => {
    const newEdge: Edge = {
      id: `edge-${connection.source}-${connection.target}`,
      source: connection.source || '',
      target: connection.target || '',
      type: 'default'
    };
    
    setEdges(prev => [...prev, newEdge]);
  }, []);

  const handleSave = async () => {
    if (!pipeline_id) return;
    
    setIsSaving(true);
    try {
      const updateData = {
        flowNodes: nodes.map(node => ({
          blockId: node.id,
          blockType: node.data.blockType || node.type,
          position: node.position,
          data: node.data
        }))
      };
      
      await updatePipeline(pipeline_id, updateData);
      showToast({ type: 'success', message: '파이프라인이 저장되었습니다.' });
    } catch (err) {
      console.error('Error saving pipeline:', err);
      showToast({ type: 'error', message: '파이프라인 저장에 실패했습니다.' });
    } finally {
      setIsSaving(false);
    }
  };

  const handleRun = async () => {
    if (!pipeline_id) return;
    
    setIsRunning(true);
    try {
      const result = await executePipeline(pipeline_id);
      setBuildInfo({
        buildId: result.buildId,
        buildNumber: result.buildNumber,
        imageTag: result.imageTag,
        ecrImageUri: result.ecrImageUri
      });
      
      showToast({ type: 'success', message: '파이프라인 실행이 시작되었습니다.' });
      
      // 빌드 상태 폴링 시작
      startBuildStatusPolling(result.buildId);
    } catch (err) {
      console.error('Error running pipeline:', err);
      showToast({ type: 'error', message: '파이프라인 실행에 실패했습니다.' });
    } finally {
      setIsRunning(false);
    }
  };

  const startBuildStatusPolling = (buildId: string) => {
    if (statusPollingIntervalRef.current) {
      clearInterval(statusPollingIntervalRef.current);
    }
    
    statusPollingIntervalRef.current = setInterval(async () => {
      try {
        // 빌드 상태 API 호출 (실제 구현 필요)
        // const status = await getBuildStatus(buildId);
        // setBuildStatus(status);
        
        // 임시로 상태 업데이트
        setBuildStatus({
          buildStatus: 'IN_PROGRESS',
          currentPhase: 'Building...',
          startTime: new Date().toISOString()
        });
      } catch (err) {
        console.error('Error polling build status:', err);
      }
    }, 5000);
  };

  const handleReset = () => {
    setNodes([]);
    setEdges([]);
    setBuildInfo(null);
    setBuildStatus(null);
    showToast({ type: 'info', message: '파이프라인이 초기화되었습니다.' });
  };

  const nodeTypes = {
    default: (props: any) => {
      // 노드 타입 컴포넌트 (실제 구현에서는 BaseNode 사용)
      return (
        <div className="rounded border bg-white p-2 shadow-sm">
          {props.data.label}
        </div>
      );
    }
  };

  const edgeTypes = {};

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center">
        <div className="h-12 w-12 animate-spin rounded-full border-b-2 border-purple-600"></div>
      </div>
    );
  }

  if (error || !pipeline) {
    return (
      <div className="flex h-screen flex-col items-center justify-center">
        <h2 className="text-xl font-semibold text-gray-900">파이프라인을 불러올 수 없습니다</h2>
        <p className="mt-2 text-gray-600">{error}</p>
        <button
          onClick={() => navigate(`/projects/${project_id}/pipelines`)}
          className="mt-4 rounded-lg bg-purple-600 px-4 py-2 text-white hover:bg-purple-700"
        >
          파이프라인 목록으로 돌아가기
        </button>
      </div>
    );
  }

  return (
    <div className="flex h-screen flex-col bg-gray-50">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-gray-200 bg-white px-6 py-4">
        <div className="flex items-center gap-4">
          <button
            onClick={() => navigate(`/projects/${project_id}/pipelines`)}
            className="flex items-center gap-2 text-gray-600 hover:text-gray-900"
          >
            <ArrowLeft className="h-5 w-5" />
            돌아가기
          </button>
          <div>
            <h1 className="text-xl font-semibold text-gray-900">{pipeline.pipelineName}</h1>
            <p className="text-sm text-gray-600">파이프라인 편집</p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {/* Build Status */}
          {buildStatus && (
            <BuildStatus
              status={buildStatus.buildStatus}
              currentPhase={buildStatus.currentPhase}
              startTime={buildStatus.startTime}
              endTime={buildStatus.endTime}
              compact
            />
          )}

          {/* Action Buttons */}
          <div className="flex items-center gap-2">
            <button
              onClick={handleReset}
              className="flex items-center gap-2 rounded-lg border border-gray-300 px-3 py-2 text-gray-700 hover:bg-gray-50"
            >
              <RotateCcw className="h-4 w-4" />
              초기화
            </button>

            <button
              onClick={handleSave}
              disabled={isSaving}
              className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-white hover:bg-blue-700 disabled:opacity-50"
            >
              {isSaving ? (
                <LoaderCircle className="h-4 w-4 animate-spin" />
              ) : (
                <Save className="h-4 w-4" />
              )}
              저장
            </button>

            <button
              onClick={handleRun}
              disabled={isRunning || isExecuting}
              className="flex items-center gap-2 rounded-lg bg-green-600 px-4 py-2 text-white hover:bg-green-700 disabled:opacity-50"
            >
              {isRunning ? (
                <LoaderCircle className="h-4 w-4 animate-spin" />
              ) : (
                <Play className="h-4 w-4" />
              )}
              실행
            </button>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex flex-1 overflow-hidden">
        {/* Sidebar */}
        <FlowSidebar onAddNode={handleAddNode} />

        {/* Flow Canvas */}
        <div className="flex-1">
          <ReactFlowProvider>
            <FlowCanvas
              nodes={nodes}
              edges={edges}
              nodeTypes={nodeTypes}
              edgeTypes={edgeTypes}
              onConnect={onConnect}
              handleFlowInit={handleFlowInit}
              onDragOver={handleDragOver}
              handleAddNode={handleAddNode}
            />
          </ReactFlowProvider>
        </div>
      </div>

      {/* Build Info Panel */}
      {buildInfo && (
        <div className="border-t border-gray-200 bg-white p-4">
          <h3 className="font-semibold text-gray-900">빌드 정보</h3>
          <div className="mt-2 grid grid-cols-2 gap-4 text-sm">
            <div>
              <span className="text-gray-600">빌드 ID:</span>
              <span className="ml-2 font-mono">{buildInfo.buildId}</span>
            </div>
            <div>
              <span className="text-gray-600">빌드 번호:</span>
              <span className="ml-2 font-mono">{buildInfo.buildNumber}</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

const PipelineDetailPage: React.FC<PipelineDetailPageProps> = () => {
  return (
    <ReactFlowProvider>
      <PipelineDetailInner />
    </ReactFlowProvider>
  );
};

export default PipelineDetailPage;
