import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import * as THREE from 'three';
import { useWorkspaceStore } from '../../store/useWorkspaceStore';
import { getPbrMaterial } from '../materials/pbrMaterials';
import { ScaleReferenceProps } from '../meshes/DeskModules3D';

export const VyuhConfigurator: React.FC = () => {
  const { vyuh, showDimensionsMm, showScaleProps } = useWorkspaceStore();
  const {
    surfaceMaterial,
    hasJaliSuperstructure,
    pegShelf,
    pegPenCup,
    pegHeadphoneCradle,
    pegCableHooks,
    hasSpeakerPlinths,
    hasFlushQi2AndUsbHub,
    lowerBayPosition,
    showUpsScaleBlock,
  } = vyuh;

  const w = 1.2; // 120 cm compact urban footprint
  const d = 0.6; // 60 cm depth
  const deskY = 0.75;

  const targetBayY =
    lowerBayPosition === 'low-footrest'
      ? 0.15
      : lowerBayPosition === 'mid-ups-bay'
        ? 0.31
        : 0.48;
  const targetBayRotX = lowerBayPosition === 'low-footrest' ? 0.22 : 0;

  const bayGroupRef = useRef<THREE.Group>(null);
  const animBayY = useRef(targetBayY);
  const animBayRot = useRef(targetBayRotX);

  useFrame((_, delta) => {
    const k = Math.min(1, delta * 7);
    animBayY.current = THREE.MathUtils.lerp(animBayY.current, targetBayY, k);
    animBayRot.current = THREE.MathUtils.lerp(animBayRot.current, targetBayRotX, k);
    if (bayGroupRef.current) {
      bayGroupRef.current.position.y = animBayY.current;
      bayGroupRef.current.rotation.x = animBayRot.current;
    }
  });

  const topMat = useMemo(() => getPbrMaterial(surfaceMaterial, [1, 0.6]), [surfaceMaterial]);
  const teakMat = useMemo(() => getPbrMaterial('cp-teak', [1.2, 0.6]), []);
  const gurjanMat = useMemo(() => getPbrMaterial('gurjan-ply'), []);
  const steelMat = useMemo(() => getPbrMaterial('deccan-steel'), []);
  const brassMat = useMemo(() => getPbrMaterial('moradabad-brass'), []);
  const aluMat = useMemo(() => getPbrMaterial('brushed-alu'), []);

  return (
    <group>
      {/* 120 x 60 cm Main Compact Study Slab */}
      <mesh position={[0, deskY + 0.01, 0]} material={topMat} castShadow receiveShadow>
        <boxGeometry args={[w, 0.014, d]} />
      </mesh>
      <mesh position={[0, deskY - 0.007, 0]} material={gurjanMat} castShadow>
        <boxGeometry args={[w - 0.024, 0.02, d - 0.024]} />
      </mesh>

      {/* Embedded Flush 15W Qi2 Brass Datum Pin + 3-Port 10Gbps USB-C/A Hub */}
      {hasFlushQi2AndUsbHub && (
        <group position={[0.42, deskY + 0.018, 0.1]}>
          <mesh material={brassMat}>
            <cylinderGeometry args={[0.005, 0.005, 0.002, 16]} />
          </mesh>
          <mesh rotation={[-Math.PI / 2, 0, 0]} material={brassMat}>
            <ringGeometry args={[0.042, 0.044, 32]} />
          </mesh>
          {/* Flush 3-port 10Gbps USB-C/A Bar */}
          <mesh position={[0, 0, -0.18]} material={steelMat}>
            <boxGeometry args={[0.095, 0.003, 0.028]} />
          </mesh>
        </group>
      )}

      {/* REMOVABLE JALI LASER-CUT DECCAN-STEEL & FLUTED CP TEAK SUPERSTRUCTURE + 15 KG MONITOR BRIDGE */}
      {hasJaliSuperstructure && (
        <group position={[0, deskY + 0.017, -d / 2 + 0.04]}>
          {/* Left, Center & Right Vertical Uprights */}
          {[-0.56, 0, 0.56].map((ux, idx) => (
            <mesh key={idx} position={[ux, 0.28, 0]} material={steelMat} castShadow>
              <boxGeometry args={[0.026, 0.56, 0.028]} />
            </mesh>
          ))}

          {/* Laser-Slotted Deccan-Steel & Fluted CP Teak Jali Pegboard Backplane */}
          <mesh position={[0, 0.34, 0.004]} material={steelMat} castShadow>
            <boxGeometry args={[1.1, 0.34, 0.008]} />
          </mesh>
          {/* Fluted Teak Accent Strips & Brass Peg Grid Dots */}
          {[-0.44, -0.22, 0, 0.22, 0.44].map((jx, idx) => (
            <mesh key={idx} position={[jx, 0.34, 0.01]} material={teakMat}>
              <boxGeometry args={[0.014, 0.31, 0.006]} />
            </mesh>
          ))}

          {/* Full-Span Elevated Top Display / Instrument Bridge (15 kg capacity) */}
          <mesh position={[0, 0.55, 0.075]} material={teakMat} castShadow receiveShadow>
            <boxGeometry args={[1.18, 0.018, 0.2]} />
          </mesh>

          {/* SNAP-ON MORADABAD BRASS JALI PEGBOARD ACCESSORIES */}
          {/* 1. Floating Brass-Lip Display Shelf */}
          {pegShelf && (
            <group position={[-0.28, 0.36, 0.065]}>
              <mesh material={teakMat} castShadow>
                <boxGeometry args={[0.32, 0.014, 0.11]} />
              </mesh>
              <mesh position={[0, 0.008, 0.054]} material={brassMat}>
                <boxGeometry args={[0.32, 0.012, 0.004]} />
              </mesh>
            </group>
          )}

          {/* 2. Turned Moradabad Brass Pen & Instrument Cup */}
          {pegPenCup && (
            <mesh position={[0.16, 0.34, 0.048]} material={brassMat} castShadow>
              <cylinderGeometry args={[0.032, 0.028, 0.085, 20]} />
            </mesh>
          )}

          {/* 3. Solid Brass Reference Headphone Cradle */}
          {pegHeadphoneCradle && (
            <group position={[0.42, 0.38, 0.05]}>
              <mesh rotation={[Math.PI / 2, 0, 0]} material={brassMat} castShadow>
                <cylinderGeometry args={[0.018, 0.018, 0.075, 18]} />
              </mesh>
              <mesh position={[0, 0.014, 0.036]} material={brassMat}>
                <cylinderGeometry args={[0.026, 0.026, 0.006, 18]} />
              </mesh>
            </group>
          )}

          {/* 4. Set of Brass Cable Routing Hooks */}
          {pegCableHooks &&
            [-0.1, -0.03, 0.04].map((hx, i) => (
              <mesh key={i} position={[hx, 0.23, 0.025]} material={brassMat}>
                <boxGeometry args={[0.01, 0.024, 0.028]} />
              </mesh>
            ))}
        </group>
      )}

      {/* OPTIONAL DUAL ACOUSTIC STUDIO SPEAKER OUTRIGGER PLINTHS */}
      {hasSpeakerPlinths &&
        [-0.71, 0.71].map((sx, idx) => (
          <group
            key={idx}
            position={[sx, deskY + 0.14, -d / 2 + 0.12]}
            rotation={[0, idx === 0 ? 0.16 : -0.16, 0]}
          >
            <mesh position={[0, -0.07, 0]} material={steelMat} castShadow>
              <cylinderGeometry args={[0.016, 0.018, 0.14, 16]} />
            </mesh>
            <mesh material={teakMat} castShadow>
              <boxGeometry args={[0.19, 0.016, 0.22]} />
            </mesh>
            <mesh position={[0, 0.01, 0.105]} material={brassMat}>
              <boxGeometry args={[0.14, 0.008, 0.005]} />
            </mesh>
          </group>
        ))}

      {/* ARCHITECTURAL A-FRAME STEEL SIDE LEGS WITH 3 VERTICAL BAY MOUNTING SLOTS */}
      {[-0.55, 0.55].map((lx, idx) => (
        <group key={idx} position={[lx, 0, 0]}>
          <mesh position={[0, deskY / 2, -d / 2 + 0.06]} material={steelMat} castShadow>
            <boxGeometry args={[0.04, deskY, 0.04]} />
          </mesh>
          <mesh position={[0, deskY / 2, d / 2 - 0.06]} material={steelMat} castShadow>
            <boxGeometry args={[0.04, deskY, 0.04]} />
          </mesh>
          <mesh position={[0, 0.02, 0]} material={steelMat}>
            <boxGeometry args={[0.042, 0.032, d - 0.06]} />
          </mesh>
          {/* 3 Brass Bay Slot Markers */}
          {[0.15, 0.31, 0.48].map((sy, sIdx) => (
            <mesh
              key={sIdx}
              position={[idx === 0 ? -0.023 : 0.023, sy, -d / 2 + 0.06]}
              rotation={[0, 0, Math.PI / 2]}
              material={brassMat}
            >
              <cylinderGeometry args={[0.005, 0.005, 0.008, 12]} />
            </mesh>
          ))}
        </group>
      ))}

      {/* 3-POSITION LOWER EQUIPMENT / ONLINE-UPS / ANGLED TEAK FOOTREST BAY */}
      <group ref={bayGroupRef} position={[0, targetBayY, -0.08]} rotation={[targetBayRotX, 0, 0]}>
        <mesh material={teakMat} castShadow receiveShadow>
          <boxGeometry args={[1.06, 0.018, 0.28]} />
        </mesh>
        <mesh position={[0, -0.012, 0]} material={steelMat}>
          <boxGeometry args={[1.08, 0.012, 0.29]} />
        </mesh>

        {/* Toggleable Online-UPS / Compact Workstation Scale Proxy */}
        {showUpsScaleBlock && lowerBayPosition !== 'low-footrest' && (
          <group position={[0.26, 0.095, 0]}>
            <mesh material={aluMat} castShadow>
              <boxGeometry args={[0.22, 0.16, 0.22]} />
            </mesh>
            <mesh position={[0, 0.03, 0.112]} material={brassMat}>
              <boxGeometry args={[0.06, 0.012, 0.004]} />
            </mesh>
          </group>
        )}
      </group>

      {showScaleProps && <ScaleReferenceProps deskY={deskY + 0.018} />}

      {showDimensionsMm && (
        <Html position={[0, 0.04, d / 2 + 0.15]} center>
          <div className="px-2.5 py-0.5 bg-[#FAF8F3]/95 border border-black/15 text-[10px] font-mono-spec text-[#181614] whitespace-nowrap">
            COMPACT FOOTPRINT 1200 × 600 mm · TOTAL HEIGHT {hasJaliSuperstructure ? '1320 mm (Jali Bridge)' : '750 mm (Flat)'}
          </div>
        </Html>
      )}
    </group>
  );
};
