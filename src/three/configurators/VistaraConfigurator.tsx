import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import * as THREE from 'three';
import { useWorkspaceStore } from '../../store/useWorkspaceStore';
import { getPbrMaterial } from '../materials/pbrMaterials';
import { ScaleReferenceProps } from '../meshes/DeskModules3D';

export const VistaraConfigurator: React.FC = () => {
  const { vistara, updateVistara, showDimensionsMm, showScaleProps } = useWorkspaceStore();
  const {
    coreWidthCm,
    leftWingCm,
    rightWingCm,
    cornerReturn,
    surfaceMaterial,
    elevationMode,
    pinHeightCm,
    sitStandCm,
    chashakDeployed,
    stambhaHookDeployed,
    prabhaPosition,
    prabhaTiltDeg,
    prabhaKelvin,
    hasVistarTray,
  } = vistara;

  const coreW = coreWidthCm / 100; // 1.20 m
  const leftW = leftWingCm / 100;
  const rightW = rightWingCm / 100;
  const totalW = coreW + leftW + rightW;
  const depthM = 0.75;
  const targetH = (elevationMode === 'sit-stand' ? sitStandCm : pinHeightCm) / 100;

  // Smooth kinematic animation refs (telescopic frame -> wing panels -> elevation)
  const animLeft = useRef(leftW);
  const animRight = useRef(rightW);
  const animH = useRef(targetH);

  const leftWingGroupRef = useRef<THREE.Group>(null);
  const rightWingGroupRef = useRef<THREE.Group>(null);
  const topAssemblyRef = useRef<THREE.Group>(null);
  const leftLegXRef = useRef<THREE.Group>(null);
  const rightLegXRef = useRef<THREE.Group>(null);
  const trayRef = useRef<THREE.Mesh>(null);

  useFrame((_, delta) => {
    const kFrame = Math.min(1, delta * 7.5);
    const kWing = Math.min(1, delta * 5.2);
    animLeft.current = THREE.MathUtils.lerp(animLeft.current, leftW, kWing);
    animRight.current = THREE.MathUtils.lerp(animRight.current, rightW, kWing);
    animH.current = THREE.MathUtils.lerp(animH.current, targetH, kFrame);

    if (topAssemblyRef.current) {
      topAssemblyRef.current.position.y = animH.current;
    }
    if (leftWingGroupRef.current) {
      leftWingGroupRef.current.position.x = -(coreW / 2 + animLeft.current / 2);
    }
    if (rightWingGroupRef.current) {
      rightWingGroupRef.current.position.x = coreW / 2 + animRight.current / 2;
    }
    if (leftLegXRef.current) {
      leftLegXRef.current.position.x = -(coreW / 2 + animLeft.current - 0.11);
    }
    if (rightLegXRef.current) {
      rightLegXRef.current.position.x = coreW / 2 + animRight.current - 0.11;
    }
    if (trayRef.current) {
      const trayScaleX = Math.min(0.95, 0.5 + (animLeft.current + animRight.current) * 0.45);
      trayRef.current.scale.x = trayScaleX;
    }
  });

  const topMat = useMemo(() => getPbrMaterial(surfaceMaterial, [1.1, 0.75]), [surfaceMaterial]);
  const gurjanMat = useMemo(() => getPbrMaterial('gurjan-ply'), []);
  const steelMat = useMemo(() => getPbrMaterial('deccan-steel'), []);
  const brassMat = useMemo(() => getPbrMaterial('moradabad-brass'), []);
  const corkMat = useMemo(() => getPbrMaterial('nilgiri-cork'), []);
  const quartzMat = useMemo(() => getPbrMaterial('frosted-quartz'), []);
  const aluMat = useMemo(() => getPbrMaterial('brushed-alu'), []);

  const prabhaLightHex =
    prabhaKelvin === 2200 ? '#FFB86B' : prabhaKelvin === 3500 ? '#FFE1B5' : '#F2F6FF';
  const prabhaX =
    prabhaPosition === 'left-wing'
      ? -(coreW / 2 + leftW * 0.5)
      : prabhaPosition === 'right-wing'
        ? coreW / 2 + rightW * 0.5
        : 0;

  return (
    <group>
      {/* Subtle Rear Studio Wall Plane to catch Prabha Architectural Halo Light Wash */}
      {prabhaPosition !== 'detached' && (
        <mesh position={[0, 0.95, -0.62]} receiveShadow>
          <planeGeometry args={[3.2, 1.9]} />
          <meshStandardMaterial color="#E5DEC9" roughness={0.95} />
        </mesh>
      )}

      {/* TOP ASSEMBLY & TELESCOPIC RACK */}
      <group ref={topAssemblyRef} position={[0, targetH, 0]}>
        {/* 120 x 75 cm Core 32 mm Slab (12 mm Crown + 20 mm 21-Ply IS:710 Gurjan Core) */}
        <mesh position={[0, 0.01, 0]} material={topMat} castShadow receiveShadow>
          <boxGeometry args={[coreW, 0.012, depthM]} />
        </mesh>
        <mesh position={[0, -0.006, 0]} material={gurjanMat} castShadow>
          <boxGeometry args={[coreW - 0.024, 0.02, depthM - 0.024]} />
        </mesh>

        {/* 72 mm Brushed Brass 16A Full-Plug Rear Grommet */}
        <group position={[0.36, 0.0165, -depthM / 2 + 0.095]}>
          <mesh material={brassMat}>
            <cylinderGeometry args={[0.036, 0.036, 0.003, 32]} />
          </mesh>
          <mesh position={[0.008, 0.001, 0]} material={steelMat}>
            <cylinderGeometry args={[0.018, 0.018, 0.0035, 24]} />
          </mesh>
        </group>

        {/* LEFT ASYMMETRIC EXPANSION WING (30 / 40 / 50 / 60 cm) + Jamnagar Zero-Seam Brass Cam-Couplers */}
        {leftWingCm > 0 && (
          <group ref={leftWingGroupRef} position={[-(coreW / 2 + leftW / 2), 0, 0]}>
            <mesh position={[0, 0.01, 0]} material={topMat} castShadow receiveShadow>
              <boxGeometry args={[leftW - 0.001, 0.012, depthM]} />
            </mesh>
            <mesh position={[0, -0.006, 0]} material={gurjanMat} castShadow>
              <boxGeometry args={[leftW - 0.018, 0.02, depthM - 0.024]} />
            </mesh>
            {/* Underside Jamnagar Brass Zero-Seam Cam-Couplers */}
            {[-0.22, 0.22].map((cz, idx) => (
              <mesh key={idx} position={[leftW / 2, -0.018, cz]} material={brassMat}>
                <cylinderGeometry args={[0.012, 0.012, 0.008, 16]} />
              </mesh>
            ))}
          </group>
        )}

        {/* RIGHT ASYMMETRIC EXPANSION WING (30 / 40 / 50 / 60 cm) */}
        {rightWingCm > 0 && (
          <group ref={rightWingGroupRef} position={[coreW / 2 + rightW / 2, 0, 0]}>
            <mesh position={[0, 0.01, 0]} material={topMat} castShadow receiveShadow>
              <boxGeometry args={[rightW - 0.001, 0.012, depthM]} />
            </mesh>
            <mesh position={[0, -0.006, 0]} material={gurjanMat} castShadow>
              <boxGeometry args={[rightW - 0.018, 0.02, depthM - 0.024]} />
            </mesh>
            {[-0.22, 0.22].map((cz, idx) => (
              <mesh key={idx} position={[-rightW / 2, -0.018, cz]} material={brassMat}>
                <cylinderGeometry args={[0.012, 0.012, 0.008, 16]} />
              </mesh>
            ))}
          </group>
        )}

        {/* REVERSIBLE 80 x 50 cm L-CORNER RETURN + 5TH BRASS-FOOT COLUMN */}
        {cornerReturn !== 'off' && (
          <group
            position={[
              cornerReturn === 'left'
                ? -(coreW / 2 + leftW - 0.25)
                : coreW / 2 + rightW - 0.25,
              0,
              depthM / 2 + 0.4,
            ]}
          >
            <mesh position={[0, 0.01, 0]} material={topMat} castShadow receiveShadow>
              <boxGeometry args={[0.5, 0.012, 0.8]} />
            </mesh>
            <mesh position={[0, -0.006, 0]} material={gurjanMat} castShadow>
              <boxGeometry args={[0.476, 0.02, 0.776]} />
            </mesh>
            {/* 5th Cylindrical Deccan-Steel Column + Moradabad Brass Leveling Glide */}
            <mesh position={[0, -targetH / 2 - 0.008, 0.28]} material={steelMat} castShadow>
              <cylinderGeometry args={[0.028, 0.028, targetH - 0.02, 24]} />
            </mesh>
            <mesh position={[0, -targetH + 0.012, 0.28]} material={brassMat}>
              <cylinderGeometry args={[0.032, 0.032, 0.024, 24]} />
            </mesh>
          </group>
        )}

        {/* TELESCOPIC TATA STRUCTURA BOX-SECTION CROSSBEAMS (50x30mm Outer + 44x24mm Inner) */}
        {[-0.23, 0.23].map((rz, idx) => (
          <group key={idx} position={[0, -0.032, rz]}>
            {/* Outer central tube */}
            <mesh material={steelMat} castShadow>
              <boxGeometry args={[1.08, 0.034, 0.05]} />
            </mesh>
            {/* Inner telescoping extension rail + CNC brass thumb-lock bolts */}
            <mesh
              position={[(rightW - leftW) / 2, 0, 0]}
              material={aluMat}
              castShadow
            >
              <boxGeometry args={[totalW - 0.18, 0.026, 0.042]} />
            </mesh>
            {[-0.48, 0.48].map((bx, bIdx) => (
              <mesh key={bIdx} position={[bx, -0.02, 0]} material={brassMat}>
                <cylinderGeometry args={[0.008, 0.008, 0.012, 14]} />
              </mesh>
            ))}
          </group>
        ))}

        {/* VISTAR-TRAY: 50–95 cm Telescopic Under-Desk Power-Strip Cradle */}
        {hasVistarTray && (
          <mesh
            ref={trayRef}
            position={[0, -0.088, -depthM / 2 + 0.14]}
            material={steelMat}
            castShadow
          >
            <boxGeometry args={[1.0, 0.048, 0.145]} />
          </mesh>
        )}

        {/* CLICKABLE CHASHAK SWIVEL MORADABAD BRASS & NILGIRI CORK CHAI/COFFEE VESSEL RING */}
        <group
          position={[coreW / 2 + rightW - 0.18, -0.012, depthM / 2 - 0.02]}
          rotation={[0, chashakDeployed ? 0 : Math.PI, 0]}
          onClick={(e) => {
            e.stopPropagation();
            updateVistara({ chashakDeployed: !chashakDeployed });
          }}
        >
          <mesh position={[0, 0, 0.068]} material={brassMat} castShadow>
            <torusGeometry args={[0.05, 0.006, 14, 28]} />
          </mesh>
          {/* Nilgiri Natural Cork Thermal Liner */}
          <mesh position={[0, -0.012, 0.068]} material={corkMat}>
            <cylinderGeometry args={[0.045, 0.042, 0.028, 24, 1, true]} />
          </mesh>
        </group>

        {/* CLICKABLE STAMBHA TUCK-UNDER BRASS HEADPHONE HOOK */}
        <group
          position={[-(coreW / 2 + leftW - 0.18), -0.014, depthM / 2 - 0.02]}
          rotation={[0, stambhaHookDeployed ? 0 : Math.PI, 0]}
          onClick={(e) => {
            e.stopPropagation();
            updateVistara({ stambhaHookDeployed: !stambhaHookDeployed });
          }}
        >
          <mesh position={[0, -0.015, 0.048]} material={brassMat} castShadow>
            <boxGeometry args={[0.022, 0.008, 0.095]} />
          </mesh>
          <mesh position={[0, 0.006, 0.092]} material={brassMat}>
            <boxGeometry args={[0.022, 0.032, 0.008]} />
          </mesh>
        </group>

        {/* PRABHA TILTING CRI 97+ ARCHITECTURAL HALO BAR + WIRELESS BRASS ROTARY DIMMER PUCK */}
        {prabhaPosition !== 'detached' && (
          <group position={[prabhaX, 0.024, -depthM / 2 + 0.02]}>
            <group rotation={[(prabhaTiltDeg * Math.PI) / 180, 0, 0]}>
              <mesh material={aluMat} castShadow>
                <boxGeometry args={[0.88, 0.018, 0.026]} />
              </mesh>
              <mesh position={[0, 0.002, -0.012]} material={quartzMat}>
                <boxGeometry args={[0.84, 0.012, 0.008]} />
              </mesh>
            </group>
            <pointLight
              position={[0, 0.12, -0.08]}
              intensity={1.35}
              distance={1.6}
              color={prabhaLightHex}
            />
            {/* Wireless Knurled Moradabad Brass Dimmer Puck on Deck */}
            <mesh position={[0.28, -0.004, 0.16]} material={brassMat} castShadow>
              <cylinderGeometry args={[0.024, 0.026, 0.016, 24]} />
            </mesh>
          </group>
        )}
      </group>

      {/* LEFT & RIGHT TELESCOPIC LEGS (5-Pin Detent Brass Pins OR 2x800N Electric Columns) */}
      {[leftLegXRef, rightLegXRef].map((refObj, sideIdx) => {
        const defaultX =
          sideIdx === 0 ? -(coreW / 2 + leftW - 0.11) : coreW / 2 + rightW - 0.11;
        return (
          <group key={sideIdx} ref={refObj} position={[defaultX, 0, 0]}>
            {/* Floor T-Foot + Moradabad Brass Leveling Glides */}
            <mesh position={[0, 0.016, 0]} material={steelMat} castShadow>
              <boxGeometry args={[0.07, 0.028, 0.62]} />
            </mesh>
            {[-0.27, 0.27].map((gz, gIdx) => (
              <mesh key={gIdx} position={[0, 0.008, gz]} material={brassMat}>
                <cylinderGeometry args={[0.02, 0.02, 0.016, 18]} />
              </mesh>
            ))}

            {/* Outer Lower Column */}
            <mesh position={[0, 0.32, 0]} material={steelMat} castShadow>
              <boxGeometry args={[0.064, 0.6, 0.064]} />
            </mesh>
            {/* Inner Telescoping Upper Column */}
            <mesh position={[0, targetH - 0.3, 0]} material={aluMat} castShadow>
              <boxGeometry args={[0.052, 0.56, 0.052]} />
            </mesh>

            {/* 5 Visible Brass Ergonomic Detent Pins (70 / 75 / 80 / 85 / 90 cm) */}
            {elevationMode === 'pin-lock' &&
              [0.42, 0.46, 0.5, 0.54, 0.58].map((py, pIdx) => (
                <mesh
                  key={pIdx}
                  position={[sideIdx === 0 ? -0.034 : 0.034, py, 0]}
                  rotation={[0, 0, Math.PI / 2]}
                  material={brassMat}
                >
                  <cylinderGeometry args={[0.0045, 0.0045, 0.012, 12]} />
                </mesh>
              ))}
          </group>
        );
      })}

      {showScaleProps && <ScaleReferenceProps deskY={targetH + 0.018} />}

      {showDimensionsMm && (
        <Html position={[(rightW - leftW) / 2, 0.04, depthM / 2 + 0.16]} center>
          <div className="px-2.5 py-0.5 bg-[#FAF8F3]/95 border border-black/15 text-[10px] font-mono-spec text-[#181614] whitespace-nowrap">
            TOTAL SPAN {Math.round(totalW * 1000)} mm (L+{leftWingCm * 10} / Core 1200 / R+{rightWingCm * 10}) · HEIGHT {Math.round(targetH * 1000)} mm
          </div>
        </Html>
      )}
    </group>
  );
};
