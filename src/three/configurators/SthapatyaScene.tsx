import React, { useMemo } from 'react';
import { Html } from '@react-three/drei';
import { useWorkspaceStore } from '../../store/useWorkspaceStore';
import { getPbrMaterial } from '../materials/pbrMaterials';
import { ScaleReferenceProps } from '../meshes/DeskModules3D';

export const SthapatyaScene: React.FC = () => {
  const { sthapatya, updateSthapatya, showDimensionsMm, showScaleProps } = useWorkspaceStore();
  const {
    widthCm,
    depthCm,
    surfaceMaterial,
    legSystem,
    elevationCm,
    stanchionUp,
    briefcasePinOut,
    vidyutOpen,
    hasGuptiDrawer,
    hasJhulaHammock,
  } = sthapatya;

  const w = widthCm / 100;
  const d = depthCm / 100;
  const h = legSystem === 'sit-stand' ? elevationCm / 100 : 0.75;

  // World-space UV compensation so wood grain never stretches when width/depth sliders move
  const topMat = useMemo(
    () => getPbrMaterial(surfaceMaterial, [w / 1.4, d / 0.75]),
    [surfaceMaterial, w, d]
  );
  const gurjanMat = useMemo(() => getPbrMaterial('gurjan-ply'), []);
  const teakLegMat = useMemo(() => getPbrMaterial('cp-teak', [1, 3]), []);
  const steelMat = useMemo(() => getPbrMaterial('deccan-steel'), []);
  const brassMat = useMemo(() => getPbrMaterial('moradabad-brass'), []);
  const coirMat = useMemo(() => getPbrMaterial('kerala-coir'), []);
  const leatherMat = useMemo(() => getPbrMaterial('kanpur-espresso'), []);
  const cottonMat = useMemo(() => getPbrMaterial('kala-cotton'), []);

  const legX = w / 2 - 0.16;

  return (
    <group>
      {/* Continuous Parametric Monolith Top Slab (36 mm total: 14 mm crown + 22 mm 45° chamfered 21-ply Gurjan core) */}
      <group position={[0, h, 0]}>
        {/* Upper Crown Slab */}
        <mesh position={[0, 0.011, 0]} material={topMat} castShadow receiveShadow>
          <boxGeometry args={[w, 0.014, d]} />
        </mesh>
        {/* 45° Chamfered 21-Ply Gurjan BWP Underside */}
        <mesh position={[0, -0.007, 0]} material={gurjanMat} castShadow receiveShadow>
          <boxGeometry args={[w - 0.038, 0.022, d - 0.038]} />
        </mesh>

        {/* Full-Span Rear Cable Channel with Kerala Black Coir Bristle Dust Seal */}
        <mesh position={[0, 0.0185, -d / 2 + 0.075]} material={coirMat}>
          <boxGeometry args={[w * 0.74, 0.003, 0.034]} />
        </mesh>
        <mesh position={[0, -0.036, -d / 2 + 0.075]} material={steelMat}>
          <boxGeometry args={[w * 0.74, 0.052, 0.095]} />
        </mesh>

        {/* Clickable Flush Vidyut Rotary Brass 230V + 100W GaN Puck */}
        <group
          position={[w / 2 - 0.22, 0.0185, -d / 2 + 0.16]}
          onClick={(e) => {
            e.stopPropagation();
            updateSthapatya({ vidyutOpen: !vidyutOpen });
          }}
        >
          <mesh material={steelMat}>
            <cylinderGeometry args={[0.052, 0.052, 0.004, 32]} />
          </mesh>
          <mesh
            position={[vidyutOpen ? 0.028 : 0, 0.003, 0]}
            material={brassMat}
            castShadow
          >
            <cylinderGeometry args={[0.047, 0.047, 0.003, 32]} />
          </mesh>
        </group>

        {/* Clickable Stambha Pivot Brass Headphone Stanchion */}
        <group
          position={[-w / 2 + 0.22, 0.018, -d / 2 + 0.09]}
          rotation={[stanchionUp ? 0 : Math.PI / 2.1, 0, 0]}
          onClick={(e) => {
            e.stopPropagation();
            updateSthapatya({ stanchionUp: !stanchionUp });
          }}
        >
          <mesh position={[0, 0.095, 0]} material={brassMat} castShadow>
            <cylinderGeometry args={[0.007, 0.009, 0.19, 16]} />
          </mesh>
          <mesh position={[0, 0.185, 0.024]} rotation={[Math.PI / 2, 0, 0]} material={brassMat}>
            <cylinderGeometry args={[0.014, 0.014, 0.058, 18]} />
          </mesh>
        </group>

        {/* Clickable Retractable Moradabad Brass Briefcase Pin */}
        <group
          position={[w / 2 - (briefcasePinOut ? -0.045 : 0.03), -0.008, d * 0.16]}
          rotation={[0, 0, Math.PI / 2]}
          onClick={(e) => {
            e.stopPropagation();
            updateSthapatya({ briefcasePinOut: !briefcasePinOut });
          }}
        >
          <mesh material={brassMat} castShadow>
            <cylinderGeometry args={[0.008, 0.008, 0.11, 16]} />
          </mesh>
          <mesh position={[0, -0.056, 0]} material={brassMat}>
            <cylinderGeometry args={[0.013, 0.013, 0.008, 16]} />
          </mesh>
        </group>

        {/* Optional Gupti Under-Chassis Slim Lockable Drawer (48 mm profile) */}
        {hasGuptiDrawer && (
          <group position={[0.24, -0.042, d / 2 - 0.19]}>
            <mesh material={steelMat} castShadow>
              <boxGeometry args={[0.52, 0.046, 0.32]} />
            </mesh>
            {/* Brass cam lock & pull lip */}
            <mesh position={[0, 0, 0.162]} rotation={[Math.PI / 2, 0, 0]} material={brassMat}>
              <cylinderGeometry args={[0.007, 0.007, 0.006, 16]} />
            </mesh>
          </group>
        )}

        {/* Optional Jhula Kanpur Saddle-Leather & Kutch Kala-Cotton Cable Hammock */}
        {hasJhulaHammock && (
          <group position={[-0.18, -0.072, -d / 2 + 0.18]}>
            <mesh rotation={[0, 0, 0]} material={cottonMat} castShadow>
              <cylinderGeometry args={[0.085, 0.085, 0.66, 20, 1, true, Math.PI * 0.15, Math.PI * 0.7]} />
            </mesh>
            {[-0.31, 0.31].map((sx, idx) => (
              <mesh key={idx} position={[sx, 0.03, 0]} material={leatherMat}>
                <boxGeometry args={[0.028, 0.07, 0.17]} />
              </mesh>
            ))}
          </group>
        )}

        {/* Brass Bezel Sit-Stand Memory Paddle */}
        {legSystem === 'sit-stand' && (
          <mesh position={[w / 2 - 0.18, -0.022, d / 2 - 0.04]} material={brassMat}>
            <boxGeometry args={[0.085, 0.014, 0.045]} />
          </mesh>
        )}
      </group>

      {/* LEG SYSTEMS */}
      {[-legX, legX].map((lx, idx) => (
        <group key={idx} position={[lx, 0, 0]}>
          {legSystem === 'vriksha-teak' || legSystem === 'vriksha-steel' ? (
            /* Vriksha Architectural Y-Branching Legs */
            <group>
              {/* Front & Rear angled struts meeting central spine */}
              <mesh
                position={[0, h * 0.48, d * 0.16]}
                rotation={[-0.24, 0, 0]}
                material={legSystem === 'vriksha-teak' ? teakLegMat : steelMat}
                castShadow
              >
                <boxGeometry args={[0.048, h * 0.98, 0.056]} />
              </mesh>
              <mesh
                position={[0, h * 0.48, -d * 0.16]}
                rotation={[0.24, 0, 0]}
                material={legSystem === 'vriksha-teak' ? teakLegMat : steelMat}
                castShadow
              >
                <boxGeometry args={[0.048, h * 0.98, 0.056]} />
              </mesh>
              {/* Top mounting spreader + Brass leveling glides */}
              <mesh position={[0, h - 0.032, 0]} material={steelMat}>
                <boxGeometry args={[0.062, 0.028, d * 0.72]} />
              </mesh>
              <mesh position={[0, 0.012, d * 0.27]} material={brassMat}>
                <cylinderGeometry args={[0.02, 0.02, 0.024, 16]} />
              </mesh>
              <mesh position={[0, 0.012, -d * 0.27]} material={brassMat}>
                <cylinderGeometry args={[0.02, 0.02, 0.024, 16]} />
              </mesh>
            </group>
          ) : (
            /* Telescopic Pune/Coimbatore Dual-Stage 2 x 800N Brushless Sit-Stand Columns */
            <group>
              {/* Floor T-Foot */}
              <mesh position={[0, 0.016, 0]} material={steelMat} castShadow>
                <boxGeometry args={[0.085, 0.032, Math.min(0.68, d * 0.82)]} />
              </mesh>
              {/* Outer Lower Shroud (fixed height 58 cm) */}
              <mesh position={[0, 0.31, 0]} material={steelMat} castShadow>
                <boxGeometry args={[0.076, 0.58, 0.076]} />
              </mesh>
              {/* Inner Telescoping Stage (animates smoothly with elevationCm 65 -> 125 cm!) */}
              <mesh position={[0, h - 0.31, 0]} material={steelMat} castShadow>
                <boxGeometry args={[0.062, 0.58, 0.062]} />
              </mesh>
              {/* Brass collar accent */}
              <mesh position={[0, 0.6, 0]} material={brassMat}>
                <boxGeometry args={[0.08, 0.012, 0.08]} />
              </mesh>
            </group>
          )}
        </group>
      ))}

      {showScaleProps && <ScaleReferenceProps deskY={h + 0.019} />}

      {showDimensionsMm && (
        <>
          <Html position={[0, 0.04, d / 2 + 0.16]} center>
            <div className="px-2.5 py-0.5 bg-[#FAF8F3]/95 border border-black/15 text-[10px] font-mono-spec text-[#181614] whitespace-nowrap">
              WIDTH {widthCm * 10} mm · DEPTH {depthCm * 10} mm · ELEVATION {Math.round(h * 1000)} mm
            </div>
          </Html>
        </>
      )}
    </group>
  );
};
