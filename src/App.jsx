import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import ReactFlow, {
  Background,
  Controls,
  MiniMap,
  addEdge,
  applyEdgeChanges,
  applyNodeChanges,
  ReactFlowProvider,
  useReactFlow,
} from "reactflow";
import "reactflow/dist/style.css";

/**
 * ReactFlow Playground
 * Features:
 * 1) Add node
 * 2) Edit node (label + color)
 * 3) Drag node (built-in)
 * 4) Connect with edges (built-in)
 * 5) Export to JSON (download)
 * 6) Save & Load from localStorage (auto-save)
 */

const STORAGE_KEY = "reactflow-playground-v1";

function uid() {
  // simple unique id (avoids extra deps)
  return Math.random().toString(36).slice(2, 9) + Date.now().toString(36);
}

function Toolbar({ onAdd, onExport, onImport, onClear, onSave, onLoad }) {
  return (
    <div className="pointer-events-auto flex flex-wrap gap-2 rounded-2xl bg-white/80 p-2 shadow-lg ring-1 ring-black/5 backdrop-blur supports-[backdrop-filter]:bg-white/60">
      <button onClick={onAdd} className="rounded-xl px-3 py-2 text-sm font-medium shadow hover:shadow-md bg-black text-white">Add node</button>
      <button onClick={onExport} className="rounded-xl px-3 py-2 text-sm font-medium shadow hover:shadow-md bg-white ring-1 ring-zinc-200">Export JSON</button>
      <label className="rounded-xl px-3 py-2 text-sm font-medium shadow hover:shadow-md bg-white ring-1 ring-zinc-200 cursor-pointer">
        Import JSON
        <input type="file" accept="application/json" className="hidden" onChange={onImport} />
      </label>
      <button onClick={onSave} className="rounded-xl px-3 py-2 text-sm font-medium shadow hover:shadow-md bg-white ring-1 ring-zinc-200">Save</button>
      <button onClick={onLoad} className="rounded-xl px-3 py-2 text-sm font-medium shadow hover:shadow-md bg-white ring-1 ring-zinc-200">Load</button>
      <button onClick={onClear} className="rounded-xl px-3 py-2 text-sm font-medium shadow hover:shadow-md bg-white ring-1 ring-red-200 text-red-600">Clear</button>
    </div>
  );
}

function Sidebar({ selectedNode, onUpdate, onDelete }) {
  const [label, setLabel] = useState(selectedNode?.data?.label || "");
  const [color, setColor] = useState(selectedNode?.style?.background || "#fef08a");

  useEffect(() => {
    setLabel(selectedNode?.data?.label || "");
    setColor(selectedNode?.style?.background || "#fef08a");
  }, [selectedNode]);

  if (!selectedNode) return (
    <div className="h-full w-72 border-l bg-white/70 p-4 backdrop-blur">
      <p className="text-sm text-zinc-500">Select a node to edit.</p>
    </div>
  );

  return (
    <div className="h-full w-72 border-l bg-white/70 p-4 backdrop-blur">
      <div className="mb-4">
        <h3 className="text-lg font-semibold">Edit node</h3>
        <p className="text-xs text-zinc-500">ID: {selectedNode.id}</p>
      </div>
      <label className="block text-sm font-medium">Label</label>
      <input
        className="mt-1 w-full rounded-xl border px-3 py-2 text-sm"
        value={label}
        onChange={(e) => setLabel(e.target.value)}
        placeholder="Node label"
      />
      <label className="mt-4 block text-sm font-medium">Color</label>
      <input
        type="color"
        className="mt-1 h-10 w-full cursor-pointer rounded-xl border px-2"
        value={color}
        onChange={(e) => setColor(e.target.value)}
      />
      <div className="mt-4 flex gap-2">
        <button
          onClick={() => onUpdate({ label, color })}
          className="rounded-xl bg-black px-3 py-2 text-sm font-medium text-white shadow hover:shadow-md"
        >
          Save changes
        </button>
        <button
          onClick={onDelete}
          className="rounded-xl bg-white px-3 py-2 text-sm font-medium text-red-600 ring-1 ring-red-200 shadow hover:shadow-md"
        >
          Delete node
        </button>
      </div>
    </div>
  );
}

function FlowInner() {
  const reactFlow = useReactFlow();
  const [nodes, setNodes] = useState([]);
  const [edges, setEdges] = useState([]);
  const [selectedNodeId, setSelectedNodeId] = useState(null);

  // Load from localStorage on first mount
  useEffect(() => {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      try {
        const { nodes: n, edges: e } = JSON.parse(raw);
        setNodes(n || []);
        setEdges(e || []);
        // fit view after a tick
        setTimeout(() => reactFlow.fitView({ padding: 0.2 }), 0);
      } catch (err) {
        console.error("Failed to parse saved flow", err);
      }
    } else {
      // start with one example node
      const startId = uid();
      setNodes([
        {
          id: startId,
          position: { x: 200, y: 120 },
          data: { label: "Double-click to select" },
          style: { background: "#e0f2fe", padding: 8, borderRadius: 12, border: "1px solid #bae6fd" },
        },
      ]);
    }
  }, []);

  // Auto-save when nodes/edges change
  useEffect(() => {
    const payload = JSON.stringify({ nodes, edges });
    localStorage.setItem(STORAGE_KEY, payload);
  }, [nodes, edges]);

  const onNodesChange = useCallback((changes) => {
    setNodes((nds) => applyNodeChanges(changes, nds));
  }, []);

  const onEdgesChange = useCallback((changes) => {
    setEdges((eds) => applyEdgeChanges(changes, eds));
  }, []);

  const onConnect = useCallback((connection) => {
    setEdges((eds) => addEdge({ ...connection, animated: true }, eds));
  }, []);

  const onAddNode = useCallback(() => {
    const id = uid();
    const viewport = reactFlow.getViewport();
    const center = reactFlow.project({ x: viewport.x * -1 + 300, y: viewport.y * -1 + 200 });

    setNodes((nds) => [
      ...nds,
      {
        id,
        position: { x: center.x, y: center.y },
        data: { label: `Node ${nds.length + 1}` },
        style: { background: "#fef08a", padding: 8, borderRadius: 12, border: "1px solid #fde68a" },
      },
    ]);
  }, [reactFlow]);

  const onExport = useCallback(() => {
    const data = { nodes, edges };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `reactflow-export-${new Date().toISOString().replace(/[:.]/g, "-")}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }, [nodes, edges]);

  const onImport = useCallback((e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(reader.result);
        setNodes(parsed.nodes || []);
        setEdges(parsed.edges || []);
        setSelectedNodeId(null);
        setTimeout(() => reactFlow.fitView({ padding: 0.2 }), 0);
      } catch (err) {
        alert("Invalid JSON file");
      }
    };
    reader.readAsText(file);
    e.target.value = ""; // reset input
  }, [reactFlow]);

  const onSave = useCallback(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ nodes, edges }));
  }, [nodes, edges]);

  const onLoad = useCallback(() => {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return;
    try {
      const { nodes: n, edges: e } = JSON.parse(raw);
      setNodes(n || []);
      setEdges(e || []);
      setSelectedNodeId(null);
      setTimeout(() => reactFlow.fitView({ padding: 0.2 }), 0);
    } catch (err) {
      alert("Failed to load saved flow");
    }
  }, [reactFlow]);

  const onClear = useCallback(() => {
    setNodes([]);
    setEdges([]);
    setSelectedNodeId(null);
  }, []);

  const selectedNode = useMemo(() => nodes.find((n) => n.id === selectedNodeId) || null, [nodes, selectedNodeId]);

  const handleUpdateNode = useCallback(({ label, color }) => {
    if (!selectedNodeId) return;
    setNodes((nds) => nds.map((n) => (n.id === selectedNodeId ? {
      ...n,
      data: { ...n.data, label },
      style: { ...(n.style || {}), background: color },
    } : n)));
  }, [selectedNodeId]);

  const handleDeleteNode = useCallback(() => {
    if (!selectedNodeId) return;
    setEdges((eds) => eds.filter((e) => e.source !== selectedNodeId && e.target !== selectedNodeId));
    setNodes((nds) => nds.filter((n) => n.id !== selectedNodeId));
    setSelectedNodeId(null);
  }, [selectedNodeId]);

  const onNodeDoubleClick = useCallback((_, node) => {
    setSelectedNodeId(node.id);
  }, []);

  const onPaneClick = useCallback(() => setSelectedNodeId(null), []);

  return (
    <div className="flex h-[80vh] w-full overflow-hidden rounded-2xl border shadow-sm">
      <div className="relative flex-1">
        {/* Floating toolbar */}
        <div className="pointer-events-none absolute left-4 top-4 z-10">
          <Toolbar
            onAdd={onAddNode}
            onExport={onExport}
            onImport={onImport}
            onClear={onClear}
            onSave={onSave}
            onLoad={onLoad}
          />
        </div>

        <ReactFlow
          nodes={nodes}
          edges={edges}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          onConnect={onConnect}
          onPaneClick={onPaneClick}
          onNodeDoubleClick={onNodeDoubleClick}
          fitView
        >
          <MiniMap pannable zoomable className="!bg-white/60 backdrop-blur" />
          <Controls />
          <Background gap={16} />
        </ReactFlow>
      </div>

      {/* Sidebar */}
      <Sidebar selectedNode={selectedNode} onUpdate={handleUpdateNode} onDelete={handleDeleteNode} />
    </div>
  );
}

export default function ReactFlowPlayground() {
  return (
    <div className="mx-auto max-w-6xl p-4">
      <h1 className="mb-2 text-2xl font-bold">ReactFlow Playground</h1>
      <p className="mb-4 text-sm text-zinc-600">Add nodes, double‑click a node to edit, drag to move, drag connectors to create edges. Use the toolbar to export/import JSON or save to localStorage.</p>
      <div className="rounded-2xl border bg-white p-3">
        <ReactFlowProvider>
          <FlowInner />
        </ReactFlowProvider>
      </div>
    </div>
  );
}
