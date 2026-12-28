import React, { useMemo } from 'react';
import * as THREE from 'three';
import { getPbrMaterial } from '../materials/pbrMaterials';
import type { MaterialId, ModuleId } from '../../data/catalog';

interface ChatushModuleMeshProps {
  moduleId: ModuleId;
  materialId: MaterialId;
  position?: [number, number, number];
  selected?: boolean;
  onClick?: () => void;
  vidyutOpen?: boolean;
  chakraAngleDeg?: number;
  showUndersideCutaway?: boolean;
}

/**
 * CAD-accurate 350 x 350 x 42 mm Chatush interlocking module
 * 1.000 Three.js unit = 1.000 meter -> 0.348 m top (2 mm micro-reveal) x 0.042 m thickness
 */
export const ChatushModuleMesh: React.FC<ChatushModuleMeshProps> = ({
  moduleId,
  materialId,
  position = [0, 0, 0],
  selected = false,
  onClick,
  vidyutOpen = true,
  chakraAngleDeg = 25,
  showUndersideCutaway = false,
}) => {
  const topMat = useMemo(() => getPbrMaterial(materialId, [1, 1]), [materialId]);
  const gurjanMat = useMemo(() => getPbrMaterial('gurjan-ply'), []);
  const brassMat = useMemo(() => getPbrMaterial('moradabad-brass'), []);
  const steelMat = useMemo(() => getPbrMaterial('deccan-steel'), []);
  const aluMat = useMemo(() => getPbrMaterial('brushed-alu'), []);

  const rotRad = (chakraAngleDeg * Math.PI) / 180;

  return (
    <group
      position={position}
      onClick={(e) => {
        if (onClick) {
          e.stopPropagation();
          onClick();
        }
      }}
    >
      {/* 21-Ply Gurjan BWP Calibrated Core (lower 28 mm with beveled edge) */}
      <mesh position={[0, -0.006, 0]} material={gurjanMat} castShadow receiveShadow>
        <boxGeometry args={[0.344, 0.028, 0.344]} />
      </mesh>

      {/* Top Crown / Surface Layer (upper 14 mm) */}
      <mesh
        position={[0, 0.014, 0]}
        material={topMat}
        castShadow
        receiveShadow
      >
        <boxGeometry
          args={[
            moduleId === 'vakra' ? 0.338 : 0.347,
            0.014,
            moduleId === 'vakra' ? 0.338 : 0.347,
          ]}
        />
      </mesh>

      {/* Vakra Radiused Corner Sweep Accent */}
      {moduleId === 'vakra' && (
        <mesh position={[0.04, 0.014, 0.04]} material={topMat} castShadow>
          <cylinderGeometry args={[0.132, 0.132, 0.0142, 28]} />
        </mesh>
      )}

      {/* Selection Brass Perimeter Frame */}
      {selected && (
        <mesh position={[0, 0.022, 0]} material={brassMat}>
          <boxGeometry args={[0.351, 0.002, 0.351]} />
        </mesh>
      )}

      {/* 4-Side Jamnagar C36000 Brass Coupler Ports & Jindal SS316L Alignment Dowels */}
      {[
        [0.173, -0.006, 0, 0, 0, Math.PI / 2],
        [-0.173, -0.006, 0, 0, 0, Math.PI / 2],
        [0, -0.006, 0.173, Math.PI / 2, 0, 0],
        [0, -0.006, -0.173, Math.PI / 2, 0, 0],
      ].map(([x, y, z, rx, ry, rz], idx) => (
        <group key={idx} position={[x, y, z]} rotation={[rx, ry, rz]}>
          <mesh material={brassMat}>
            <cylinderGeometry args={[0.007, 0.007, 0.006, 16]} />
          </mesh>
          <mesh position={[0.055, 0, 0]} material={aluMat}>
            <cylinderGeometry args={[0.0045, 0.0045, 0.008, 12]} />
          </mesh>
        </group>
      ))}

      {/* MODULE-SPECIFIC MILLING & HARDWARE */}

      {/* SUTRAM: Twin CNC-chamfered cable pass-through apertures lined with Moradabad brass collars */}
      {moduleId === 'sutram' && (
        <group position={[0, 0.021, -0.05]}>
          {[-0.068, 0.068].map((xOff, i) => (
            <group key={i} position={[xOff, 0, 0]}>
              <mesh material={brassMat}>
                <torusGeometry args={[0.026, 0.004, 14, 28]} />
              </mesh>
              <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, -0.008, 0]} material={steelMat}>
                <cylinderGeometry args={[0.022, 0.022, 0.022, 20]} />
              </mesh>
            </group>
          ))}
        </group>
      )}

      {/* LEKHANI: Three parabolic fountain-pen flutes exposing 21-ply Gurjan core + resting brass pen */}
      {moduleId === 'lekhani' && (
        <group position={[0, 0.0205, 0.02]}>
          {[-0.036, 0, 0.036].map((zOff, i) => (
            <mesh
              key={i}
              position={[0, 0, zOff]}
              rotation={[0, 0, Math.PI / 2]}
              material={gurjanMat}
            >
              <cylinderGeometry args={[0.0075, 0.0075, 0.24, 16, 1, false, 0, Math.PI]} />
            </mesh>
          ))}
          {/* Executive Brass & Obsidian Fountain Pen resting in center flute */}
          <group position={[0.01, 0.004, 0]} rotation={[0, 0, Math.PI / 2]}>
            <mesh material={steelMat}>
              <cylinderGeometry args={[0.0055, 0.0048, 0.142, 16]} />
            </mesh>
            <mesh position={[0, 0.074, 0]} material={brassMat}>
              <coneGeometry args={[0.0048, 0.016, 14]} />
            </mesh>
          </group>
        </group>
      )}

      {/* DARPAN: 260 mm angled 14° ergonomic tablet & phone slot exposing Gurjan core */}
      {moduleId === 'darpan' && (
        <group position={[0, 0.021, -0.01]}>
          <mesh position={[0, -0.004, 0]} material={gurjanMat}>
            <boxGeometry args={[0.262, 0.012, 0.022]} />
          </mesh>
          {/* Seated Slate Tablet Proxy */}
          <mesh position={[-0.03, 0.072, -0.012]} rotation={[-0.24, 0, 0]} material={steelMat} castShadow>
            <boxGeometry args={[0.185, 0.135, 0.006]} />
          </mesh>
          {/* Three brass cable pass-through dots */}
          {[-0.08, 0, 0.08].map((x, idx) => (
            <mesh key={idx} position={[x, 0.001, 0.018]} material={brassMat}>
              <cylinderGeometry args={[0.004, 0.004, 0.003, 12]} />
            </mesh>
          ))}
        </group>
      )}

      {/* CHAKRA: 360° Rotating Stainless Ball-Bearing Briefing Turret */}
      {moduleId === 'chakra' && (
        <group position={[0, 0.0215, 0]}>
          {/* Outer stainless bearing ring */}
          <mesh rotation={[-Math.PI / 2, 0, 0]} material={aluMat}>
            <ringGeometry args={[0.122, 0.132, 40]} />
          </mesh>
          {/* Rotating flush disc + angled device cradle */}
          <group rotation={[0, rotRad, 0]}>
            <mesh position={[0, 0.0015, 0]} material={topMat} castShadow>
              <cylinderGeometry args={[0.12, 0.12, 0.004, 36]} />
            </mesh>
            <mesh position={[0, 0.005, 0]} material={brassMat}>
              <boxGeometry args={[0.175, 0.006, 0.016]} />
            </mesh>
          </group>
        </group>
      )}

      {/* URJA: Sub-surface 3.0 mm milled Makrana/Udaipur stone or wood 15W Qi2 wireless charger */}
      {moduleId === 'urja' && (
        <group>
          {/* Top 1.5 mm inlaid Moradabad brass datum dot */}
          <mesh position={[0, 0.0215, 0]} material={brassMat}>
            <cylinderGeometry args={[0.0045, 0.0045, 0.002, 16]} />
          </mesh>
          {/* Subtle brass magnetic alignment halo */}
          <mesh position={[0, 0.0213, 0]} rotation={[-Math.PI / 2, 0, 0]} material={brassMat}>
            <ringGeometry args={[0.043, 0.045, 32]} />
          </mesh>
          {/* Underside milled Qi2 copper coil & Tata steel carrier pocket (visible on underside / cutaway) */}
          <group position={[0, showUndersideCutaway ? 0.008 : -0.019, 0]}>
            <mesh material={steelMat}>
              <cylinderGeometry args={[0.058, 0.058, 0.005, 28]} />
            </mesh>
            <mesh position={[0, -0.003, 0]} material={brassMat}>
              <torusGeometry args={[0.036, 0.005, 12, 28]} />
            </mesh>
          </group>
        </group>
      )}

      {/* VIDYUT: Rotary Brushed Brass BIS IS:1293 230V Indian 3-Pin + Dual 100W GaN USB-C Puck */}
      {moduleId === 'vidyut' && (
        <group position={[0, 0.0215, 0]}>
          {/* Anodized 6061-T6 Bangalore CNC outer bezel */}
          <mesh material={steelMat}>
            <cylinderGeometry args={[0.064, 0.064, 0.004, 36]} />
          </mesh>
          {/* BIS IS:1293 Indian 3-pin socket pins + Dual 100W USB-C PD slots */}
          <group position={[0, 0.0025, 0]}>
            {/* Earth top pin (larger BIS IS:1293) + Live/Neutral pins */}
            <mesh position={[0, 0, -0.022]} material={brassMat}>
              <cylinderGeometry args={[0.0045, 0.0045, 0.003, 12]} />
            </mesh>
            <mesh position={[-0.015, 0, 0.002]} material={brassMat}>
              <cylinderGeometry args={[0.0035, 0.0035, 0.003, 12]} />
            </mesh>
            <mesh position={[0.015, 0, 0.002]} material={brassMat}>
              <cylinderGeometry args={[0.0035, 0.0035, 0.003, 12]} />
            </mesh>
            {/* Dual 100W GaN USB-C PD 3.1 ports */}
            <mesh position={[-0.014, 0.001, 0.027]} material={brassMat}>
              <boxGeometry args={[0.012, 0.002, 0.004]} />
            </mesh>
            <mesh position={[0.014, 0.001, 0.027]} material={brassMat}>
              <boxGeometry args={[0.012, 0.002, 0.004]} />
            </mesh>
          </group>
          {/* Rotating Moradabad Brushed Brass Lid */}
          <group rotation={[0, vidyutOpen ? Math.PI * 0.62 : 0, 0]}>
            <mesh
              position={[vidyutOpen ? 0.036 : 0, 0.0045, 0]}
              material={brassMat}
              castShadow
            >
              <cylinderGeometry
                args={[0.059, 0.059, 0.003, 36, 1, false, 0, vidyutOpen ? Math.PI * 1.15 : Math.PI * 2]}
              />
            </mesh>
          </group>
        </group>
      )}
    </group>
  );
};

/**
 * Shared Workspace Scale Reference Props (16" Laptop & Brass Cup)
 */
export const ScaleReferenceProps: React.FC<{ deskY?: number }> = ({ deskY = 0.75 }) => {
  const aluMat = useMemo(() => getPbrMaterial('brushed-alu'), []);
  const steelMat = useMemo(() => getPbrMaterial('deccan-steel'), []);
  return (
    <group position={[0, deskY, 0.05]}>
      {/* 16-inch Executive Laptop (355 x 248 mm) */}
      <mesh position={[0, 0.004, 0]} material={aluMat} castShadow>
        <boxGeometry args={[0.355, 0.008, 0.248]} />
      </mesh>
      <group position={[0, 0.008, -0.12]} rotation={[-0.28, 0, 0]}>
        <mesh position={[0, 0.115, 0]} material={aluMat} castShadow>
          <boxGeometry args={[0.355, 0.23, 0.006]} />
        </mesh>
        <mesh position={[0, 0.115, 0.0035]} material={steelMat}>
          <planeGeometry args={[0.338, 0.212]} />
        </mesh>
      </group>
    </group>
  );
};
