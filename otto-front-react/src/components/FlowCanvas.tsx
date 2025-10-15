import React, { useCallback, useRef, useEffect } from 'react';
import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
  useReactFlow,
  Node,
  Edge,
  NodeTypes,
  EdgeTypes,
  Connection,
  NodeMouseHandler,
  ReactFlowProvider
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';

interface FlowCanvasProps {
  nodes: Node[];
  edges: Edge[];
  nodeTypes: NodeTypes;
  edgeTypes: EdgeTypes;
  onConnect: (connection: Connection) => void;
  handleFlowInit: () => void;
  onDragOver: (event: React.DragEvent) => void;
  handleAddNode: (blockType: string, position: { x: number; y: number }) => void;
  onNodeDragStop?: NodeMouseHandler;
}

const FlowCanvasInner: React.FC<FlowCanvasProps> = ({
  nodes,
  edges,
  nodeTypes,
  edgeTypes,
  onConnect,
  handleFlowInit,
  onDragOver,
  handleAddNode,
  onNodeDragStop
}) => {
  const { screenToFlowPosition, fitView } = useReactFlow();
  const initialFitRef = useRef(true);

  const onDrop = useCallback((event: React.DragEvent) => {
    event.preventDefault();

    const blockType =
      event.dataTransfer?.getData('application/reactflow') ||
      event.dataTransfer?.getData('text/plain');

    if (!blockType) return;

    const position = screenToFlowPosition({
      x: event.clientX,
      y: event.clientY
    });

    console.log('🎯 Accurate drop position:', position);
    handleAddNode(blockType, position);
  }, [screenToFlowPosition, handleAddNode]);

  useEffect(() => {
    if (nodes.length > 0 && initialFitRef.current) {
      setTimeout(() => {
        fitView();
        initialFitRef.current = false;
      }, 100);
    }
  }, [nodes, fitView]);

  useEffect(() => {
    handleFlowInit();
  }, [handleFlowInit]);

  return (
    <div
      className="h-full w-full"
      role="application"
      aria-label="Flow diagram editor"
      onDragOver={onDragOver}
      onDrop={onDrop}
    >
      <ReactFlow
        nodes={nodes}
        edges={edges}
        nodeTypes={nodeTypes}
        edgeTypes={edgeTypes}
        onConnect={onConnect}
        onNodeDragStop={onNodeDragStop}
        fitView={false}
        className="bg-gray-50"
        selectNodesOnDrag={false}
        panOnScroll={true}
        panOnScrollSpeed={0.5}
        zoomOnScroll={true}
        zoomOnPinch={true}
        zoomOnDoubleClick={false}
        preventScrolling={false}
        nodesDraggable={true}
        nodesConnectable={true}
        elementsSelectable={true}
      >
        <Background gap={16} />
        <Controls />
        <MiniMap />
      </ReactFlow>
    </div>
  );
};

const FlowCanvas: React.FC<FlowCanvasProps> = (props) => {
  return (
    <ReactFlowProvider>
      <FlowCanvasInner {...props} />
    </ReactFlowProvider>
  );
};

export default FlowCanvas;
