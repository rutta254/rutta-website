"use client";

import React, { useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { OrbitControls, Html, Stars } from "@react-three/drei";
import * as THREE from "three";

type CloudNodeInfo = {
  id: string;
  title: string;
  role: string;
  position: [number, number, number];
  color: string;
};

const NODES: CloudNodeInfo[] = [
  {
    id: "beam-api",
    title: "Beam Analysis API",
    role: "FastAPI Compute & Structural Verification",
    position: [-2.8, 0.6, 0],
    color: "#38bdf8",
  },
  {
    id: "storage-mesh",
    title: "Cloud Storage & Media",
    role: "Remote Object Storage & Streaming Links",
    position: [2.8, 0.6, 0],
    color: "#a78bfa",
  },
  {
    id: "hub-core",
    title: "Rutta / Haya Hub",
    role: "Consulting, Projects & Automation",
    position: [0, 1.4, -1.5],
    color: "#34d399",
  },
];

function CloudNode({
  node,
  selected,
  onSelect,
}: {
  node: CloudNodeInfo;
  selected: boolean;
  onSelect: (n: CloudNodeInfo) => void;
}) {
  const meshRef = useRef<THREE.Mesh>(null);

  useFrame(({ clock }) => {
    if (!meshRef.current) return;
    meshRef.current.rotation.y += 0.008;
    meshRef.current.position.y =
      node.position[1] + Math.sin(clock.getElapsedTime() * 1.5 + node.position[0]) * 0.15;
  });

  return (
    <mesh
      ref={meshRef}
      position={node.position}
      scale={selected ? 1.25 : 1}
      onClick={() => onSelect(node)}
    >
      <octahedronGeometry args={[0.75, 0]} />
      <meshStandardMaterial
        color={node.color}
        emissive={node.color}
        emissiveIntensity={selected ? 0.6 : 0.25}
        roughness={0.25}
        metalness={0.6}
      />
      <Html distanceFactor={8} position={[0, 1.05, 0]} center>
        <div className="px-2.5 py-1 rounded bg-slate-900/90 text-white text-xs whitespace-nowrap border border-slate-700">
          {node.title}
        </div>
      </Html>
    </mesh>
  );
}

export default function MetaversePage() {
  const [activeNode, setActiveNode] = useState<CloudNodeInfo>(NODES[0]);

  return (
    <main className="min-h-screen bg-slate-950 text-white flex flex-col">
      <header className="p-4 border-b border-slate-800 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold">Cloud Computing Metaverse</h1>
          <p className="text-xs text-slate-400">
            Drag to orbit, scroll to zoom, click a node to inspect
          </p>
        </div>
        <div className="text-right">
          <p className="text-sm font-semibold text-sky-400">{activeNode.title}</p>
          <p className="text-xs text-slate-300">{activeNode.role}</p>
        </div>
      </header>

      <div className="flex-1 h-[75vh]">
        <Canvas camera={{ position: [0, 2.5, 7.5], fov: 50 }}>
          <color attach="background" args={["#050816"]} />
          <ambientLight intensity={0.6} />
          <directionalLight position={[5, 8, 5]} intensity={1.2} />
          <Stars radius={40} depth={20} count={1500} factor={3} fade />
          <gridHelper args={[14, 14, "#1e293b", "#0f172a"]} position={[0, -1.5, 0]} />

          {NODES.map((node) => (
            <CloudNode
              key={node.id}
              node={node}
              selected={activeNode.id === node.id}
              onSelect={setActiveNode}
            />
          ))}

          <OrbitControls enableDamping />
        </Canvas>
      </div>
    </main>
  );
}