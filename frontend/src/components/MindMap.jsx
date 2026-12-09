import StudyPanel from "./StudyPanel";
import { useMemo, useState, useEffect } from "react";

import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
  Handle,
  Position,
  useNodesState,
  useEdgesState
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import "./MindMap.css";

function ConceptNode({ data }) {
  return (
    <div className={`concept-node ${data.type}`}>

      <Handle type="target" position={Position.Top} />

      <div className="concept-node-content">

        <span className="node-label">
          {data.type === "root"
            ? "MAIN SUBJECT"
            : data.type === "concept"
              ? "MAIN CONCEPT"
              : "SUBTOPIC"}
        </span>

        <strong>{data.label}</strong>

        {data.type === "root" && (
          <span className="node-caption">
            AI generated knowledge map
          </span>
        )}

      </div>

      <Handle type="source" position={Position.Bottom} />

    </div>
  );
}


const nodeTypes = {
  conceptNode: ConceptNode
};


function MindMap({ mindMapResult, documentPages ,documentId})  {

  const [selectedNode, setSelectedNode] = useState(null);

  const { initialNodes, initialEdges } = useMemo(() => {

    if (!mindMapResult) {
      return { initialNodes: [], initialEdges: [] };
    }

    const concepts = mindMapResult.concepts || [];

    const nodes = [];
    const edges = [];

    const rootX = ((concepts.length - 1) * 300) / 2;

    // Main subject node

    nodes.push({
      id: "root",
      type: "conceptNode",
      position: {
        x: rootX,
        y: 30
      },
      data: {
        label: mindMapResult.subject,
        type: "root",
        explanation: mindMapResult.summary,
        page_numbers: []
      }
    });

    // Main concepts and their subtopics

    concepts.forEach((concept, index) => {

      const conceptId = `concept-${index}`;

      const conceptX = index * 300;

      nodes.push({
        id: conceptId,
        type: "conceptNode",
        position: {
          x: conceptX,
          y: 200
        },
        data: {
          label: concept.title,
          type: "concept",
          explanation: concept.explanation,
          page_numbers: concept.page_numbers || []
        }
      });

      edges.push({
        id: `root-${conceptId}`,
        source: "root",
        target: conceptId,
        animated: true
      });

      (concept.subtopics || []).forEach((subtopic, subIndex) => {

        const subtopicId = `${conceptId}-sub-${subIndex}`;

        nodes.push({
          id: subtopicId,
          type: "conceptNode",
          position: {
            x: conceptX,
            y: 360 + subIndex * 115
          },
          data: {
            label: subtopic.title,
            type: "subtopic",
            explanation: subtopic.explanation,
            page_numbers: subtopic.page_numbers || []
          }
        });

        edges.push({
          id: `${conceptId}-${subtopicId}`,
          source: conceptId,
          target: subtopicId,
          animated: true
        });

      });

    });

    return {
      initialNodes: nodes,
      initialEdges: edges
    };

  }, [mindMapResult]);


    const [nodes, setNodes, onNodesChange] =
    useNodesState(initialNodes);

    const [edges, setEdges, onEdgesChange] =
    useEdgesState(initialEdges);

    useEffect(() => {
    setNodes(initialNodes);
    setEdges(initialEdges);
    setSelectedNode(null);
    }, [initialNodes, initialEdges]);


  if (!mindMapResult) {
    return (
      <div className="mindmap-empty">
        <h2>No mind map generated yet</h2>
        <p>Upload a PDF and generate your first AI mind map.</p>
      </div>
    );
  }


  return (

    <div className="mindmap-workspace">

      <div className="mindmap-header">

        <div>
          <span className="mindmap-eyebrow">
            AI GENERATED KNOWLEDGE MAP
          </span>

          <h2>{mindMapResult.subject}</h2>

          <p>{mindMapResult.summary}</p>
        </div>

        <div className="mindmap-count">
          <strong>{mindMapResult.concepts.length}</strong>
          <span>Main concepts</span>
        </div>

      </div>


      <div className="mindmap-layout">

        <div className="mindmap-canvas">

          <ReactFlow
            nodes={nodes}
            edges={edges}
            nodeTypes={nodeTypes}
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
            onNodeClick={(event, node) => {
            console.log("Selected concept:", node.data);
            setSelectedNode(node.data);
            }}
            fitView
            fitViewOptions={{ padding: 0.2 }}
            minZoom={0.2}
            maxZoom={2}
          >

            <Background color="#343047" gap={22} size={1}/>

            <Controls />

            <MiniMap
              nodeColor={(node) => {
                if (node.data?.type === "root") return "#a78bfa";
                if (node.data?.type === "concept") return "#60a5fa";
                return "#34d399";
              }}
              maskColor="rgba(10,12,25,0.7)"
            />

          </ReactFlow>

        </div>


        <aside className="concept-details">

        {selectedNode ? (

            <StudyPanel
            key={selectedNode.label}
            selectedNode={selectedNode}
            documentPages={documentPages}
            documentId={documentId}
            onClear={() => setSelectedNode(null)}
            />

        ) : (

            <div className="details-placeholder">

            <div className="details-icon">✦</div>

            <h3>Explore your knowledge</h3>

            <p>
                Select any node to generate detailed
                explanations and examination-ready answers.
            </p>

            </div>

        )}

        </aside>


      </div>

    </div>

  );

}

export default MindMap;
