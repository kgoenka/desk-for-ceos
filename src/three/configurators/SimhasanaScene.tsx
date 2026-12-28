import React, { useMemo } from 'react';
import { Html } from '@react-three/drei';
import { useWorkspaceStore } from '../../store/useWorkspaceStore';
import { getPbrMaterial } from '../materials/pbrMaterials';

export const SimhasanaScene: React.FC = () => {
  const { simhasana, showDimensionsMm } = useWorkspaceStore();
  const {
    chairId,
    shellTimber,
    upholstery,
    baseFinish,
    reclineDeg,
    seatHeightCm,
    seatDepthMm,
    lumbarSlot,
    headrestTiltDeg,
    armOffsetCm,
    pairWithDeskPreview,
    showBhadohiMat,
  } = simhasana;

  const shellMat = useMemo(() => getPbrMaterial(shellTimber, [1, 1.5]), [shellTimber]);
  const seatMat = useMemo(
    () =>
      getPbrMaterial(
        chairId === 'meru'
          ? 'malabar-cane'
          : upholstery === 'malabar-cane'
            ? 'kanpur-tan'
            : upholstery
      ),
    [chairId, upholstery]
  );
  const backFrontMat = useMemo(
    () =>
      getPbrMaterial(chairId === 'vayu' || chairId === 'meru' ? 'malabar-cane' : upholstery),
    [chairId, upholstery]
  );
  const baseMat = useMemo(
    () =>
      getPbrMaterial(
        baseFinish === 'brushed-alu'
          ? 'brushed-alu'
          : baseFinish === 'deccan-steel'
            ? 'deccan-steel'
            : shellTimber
      ),
    [baseFinish, shellTimber]
  );
  const brassMat = useMemo(() => getPbrMaterial('moradabad-brass'), []);
  const steelMat = useMemo(() => getPbrMaterial('deccan-steel'), []);
  const deskTeakMat = useMemo(() => getPbrMaterial('cp-teak', [1.4, 0.8]), []);
  const gurjanMat = useMemo(() => getPbrMaterial('gurjan-ply'), []);
  const bhadohiWoolMat = useMemo(() => getPbrMaterial('bhadohi-wool'), []);

  const seatY = chairId === 'sabha' ? 0.46 : seatHeightCm / 100;
  const tiltRad = chairId === 'sabha' ? 0.12 : ((reclineDeg - 90) * Math.PI) / 180;
  const seatSlideM = chairId === 'sabha' ? 0 : seatDepthMm / 1000;
  const armH = 0.2 + armOffsetCm / 100;
  const armTopY = seatY + armH + 0.025;
  const deskBevelBottomY = 0.75 - 0.018;
  const clearanceMm = Math.round((deskBevelBottomY - armTopY) * 1000);

  return (
    <group>
      {/* OPTIONAL BHADOHI 120 x 150 CM HAND-TUFTED WORSTED WOOL & KERALA NATURAL RUBBER CHAIR MAT */}
      {showBhadohiMat && (
        <group position={[0, 0.003, 0.08]}>
          <mesh material={steelMat}>
            <boxGeometry args={[1.2, 0.002, 1.5]} />
          </mesh>
          <mesh position={[0, 0.0025, 0]} material={bhadohiWoolMat} receiveShadow>
            <boxGeometry args={[1.18, 0.004, 1.48]} />
          </mesh>
        </group>
      )}

      {/* FORGED 5-ARM ALL-METAL 150 KG BASE & 60 MM MAKHANGLIDE MARBLE-SAFE PU CASTERS */}
      {chairId !== 'sabha' ? (
        <group>
          {[0, 1, 2, 3, 4].map((i) => {
            const ang = (i * Math.PI * 2) / 5;
            return (
              <group key={i} rotation={[0, ang, 0]}>
                <mesh
                  position={[0, 0.088, 0.17]}
                  rotation={[0.08, 0, 0]}
                  material={baseMat}
                  castShadow
                >
                  <boxGeometry args={[0.044, 0.028, 0.34]} />
                </mesh>
                {/* 60 mm MakhanGlide Dual-Durometer Marble-Safe Soft PU Caster */}
                <mesh
                  position={[0, 0.032, 0.32]}
                  rotation={[0, 0, Math.PI / 2]}
                  material={steelMat}
                  castShadow
                >
                  <cylinderGeometry args={[0.03, 0.03, 0.038, 22]} />
                </mesh>
                <mesh position={[0, 0.062, 0.32]} material={brassMat}>
                  <cylinderGeometry args={[0.0085, 0.0085, 0.024, 12]} />
                </mesh>
              </group>
            );
          })}

          {/* Class-4 Heavy-Duty Pneumatic Cylinder (150 kg rating) */}
          <mesh position={[0, seatY / 2 + 0.02, 0]} material={steelMat} castShadow>
            <cylinderGeometry args={[0.026, 0.03, seatY - 0.06, 20]} />
          </mesh>
          {/* Frog Synchronized Multi-Block Mechanism Housing (90°–155° lock) */}
          <mesh position={[0, seatY - 0.036, 0.02]} material={steelMat}>
            <boxGeometry args={[0.25, 0.054, 0.29]} />
          </mesh>
        </group>
      ) : (
        <group>
          {[
            [-0.24, 0.22],
            [0.24, 0.22],
            [-0.24, -0.22],
            [0.24, -0.22],
          ].map(([lx, lz], idx) => (
            <mesh
              key={idx}
              position={[lx, seatY / 2, lz]}
              rotation={[lz > 0 ? -0.06 : 0.08, 0, lx > 0 ? 0.05 : -0.05]}
              material={baseFinish === 'deccan-steel' ? steelMat : shellMat}
              castShadow
            >
              <cylinderGeometry args={[0.02, 0.015, seatY, 16]} />
            </mesh>
          ))}
        </group>
      )}

      {/* SEAT PAN (+0 TO +50 MM SLIDING DEPTH) & ZERO-PLAY BRASS-COLLARED 4D ARMRESTS */}
      <group position={[0, seatY, 0]} rotation={[-tiltRad * 0.34, 0, 0]}>
        <group position={[0, 0, seatSlideM]}>
          <mesh position={[0, -0.008, 0.02]} material={shellMat} castShadow>
            <boxGeometry args={[chairId === 'apex' ? 0.565 : 0.52, 0.022, 0.5]} />
          </mesh>
          <mesh position={[0, 0.024, 0.025]} material={seatMat} castShadow receiveShadow>
            <boxGeometry
              args={[
                chairId === 'apex' ? 0.555 : 0.5,
                chairId === 'meru' ? 0.024 : 0.058,
                0.48,
              ]}
            />
          </mesh>
        </group>

        {/* Stiffened Zero-Play 4D Brass-Collared Armrests */}
        {[chairId === 'apex' ? -0.305 : -0.285, chairId === 'apex' ? 0.305 : 0.285].map(
          (ax, idx) => (
            <group key={idx} position={[ax, 0, 0.03]}>
              <mesh
                position={[0, armH / 2, 0]}
                material={chairId === 'sabha' ? shellMat : baseMat}
                castShadow
              >
                <boxGeometry args={[0.03, armH, 0.044]} />
              </mesh>
              <mesh
                position={[0, armH + 0.014, 0.02]}
                material={chairId === 'vayu' || chairId === 'sabha' ? shellMat : seatMat}
                castShadow
              >
                <boxGeometry args={[0.072, 0.024, 0.255]} />
              </mesh>
              <mesh position={[0, armH - 0.01, 0]} material={brassMat}>
                <boxGeometry args={[0.038, 0.012, 0.05]} />
              </mesh>
            </group>
          )
        )}

        {/* ARTICULATING BACKREST & SPINE */}
        <group position={[0, 0.03, -0.22]} rotation={[-tiltRad * 0.66, 0, 0]}>
          {[-0.12, 0.12].map((sx, idx) => (
            <mesh key={idx} position={[sx, 0.14, -0.02]} material={baseMat} castShadow>
              <boxGeometry args={[0.032, 0.28, 0.022]} />
            </mesh>
          ))}

          {/* SIMHASANA MERU: 8-RIB MERU-DANDA ARTICULATED SPINAL EXOSKELETON + VAYUWEAVE SUSPENSION */}
          {chairId === 'meru' && (
            <group position={[0, 0.34, 0]}>
              {/* Perimeter steam-bent teak suspension hoop */}
              <mesh position={[0, 0.27, 0.005]} material={shellMat} castShadow>
                <boxGeometry args={[0.49, 0.03, 0.026]} />
              </mesh>
              <mesh position={[0, -0.26, 0.005]} material={shellMat} castShadow>
                <boxGeometry args={[0.49, 0.03, 0.026]} />
              </mesh>
              {/* Zero-foam alpha-perforated VayuWeave Malabar Cane-Elastomer Mesh */}
              <mesh position={[0, 0.005, 0.01]} material={backFrontMat} castShadow receiveShadow>
                <planeGeometry args={[0.45, 0.5]} />
              </mesh>

              {/* Central External Dorsal Spine Column (shifts vertically across 3 lumbar slots!) */}
              <group position={[0, (lumbarSlot - 2) * 0.032, -0.028]}>
                <mesh material={steelMat} castShadow>
                  <boxGeometry args={[0.044, 0.48, 0.022]} />
                </mesh>
                <mesh position={[0, 0, -0.013]} material={brassMat}>
                  <boxGeometry args={[0.018, 0.44, 0.005]} />
                </mesh>
                {/* 8 Articulated Spring-Steel & Steam-Bent CP Teak Exoskeleton Ribs (4 pairs) */}
                {[-0.18, -0.07, 0.05, 0.16].map((ry, rIdx) => (
                  <group key={rIdx} position={[0, ry, 0.012]}>
                    <mesh
                      position={[-0.125, 0, 0.006]}
                      rotation={[0, 0.18, 0.06]}
                      material={shellMat}
                      castShadow
                    >
                      <boxGeometry args={[0.21, 0.022, 0.014]} />
                    </mesh>
                    <mesh
                      position={[0.125, 0, 0.006]}
                      rotation={[0, -0.18, -0.06]}
                      material={shellMat}
                      castShadow
                    >
                      <boxGeometry args={[0.21, 0.022, 0.014]} />
                    </mesh>
                  </group>
                ))}
              </group>

              {/* 2-Axis Cervical Headrest */}
              <group
                position={[0, 0.36, 0.01]}
                rotation={[(headrestTiltDeg * Math.PI) / 180, 0, 0]}
              >
                <mesh material={shellMat} castShadow>
                  <boxGeometry args={[0.31, 0.12, 0.02]} />
                </mesh>
                <mesh position={[0, 0, 0.014]} material={backFrontMat}>
                  <planeGeometry args={[0.28, 0.095]} />
                </mesh>
              </group>
            </group>
          )}

          {/* SIMHASANA APEX: TALL-STATURE (56.5 CM WIDE) 90°–155° FROG MULTIBLOCK COMMAND CHAIR */}
          {chairId === 'apex' && (
            <group position={[0, 0.37, 0]}>
              <mesh position={[0, 0, -0.018]} material={shellMat} castShadow>
                <boxGeometry args={[0.565, 0.58, 0.022]} />
              </mesh>
              <mesh position={[0, 0, 0.016]} material={backFrontMat} castShadow>
                <boxGeometry args={[0.535, 0.55, 0.044]} />
              </mesh>
              {/* Magnetic Kanpur Full-Grain Leather Cervical Pillow */}
              <group
                position={[0, 0.37, 0.014]}
                rotation={[(headrestTiltDeg * Math.PI) / 180, 0, 0]}
              >
                <mesh material={shellMat} castShadow>
                  <boxGeometry args={[0.36, 0.145, 0.022]} />
                </mesh>
                <mesh position={[0, 0, 0.025]} material={seatMat} castShadow>
                  <boxGeometry args={[0.33, 0.13, 0.038]} />
                </mesh>
              </group>
              {/* Rotary Moradabad Brass Internal Lumbar Dial */}
              <mesh
                position={[0.295, -0.14, -0.01]}
                rotation={[0, 0, Math.PI / 2]}
                material={brassMat}
              >
                <cylinderGeometry args={[0.024, 0.024, 0.018, 20]} />
              </mesh>
            </group>
          )}

          {chairId === 'vayu' && (
            <group position={[0, 0.31, 0]}>
              <mesh position={[0, 0.24, 0]} material={shellMat} castShadow>
                <boxGeometry args={[0.48, 0.042, 0.034]} />
              </mesh>
              <mesh position={[0, -0.22, 0]} material={shellMat} castShadow>
                <boxGeometry args={[0.48, 0.042, 0.034]} />
              </mesh>
              <mesh position={[-0.22, 0.01, 0]} material={shellMat} castShadow>
                <boxGeometry args={[0.042, 0.46, 0.034]} />
              </mesh>
              <mesh position={[0.22, 0.01, 0]} material={shellMat} castShadow>
                <boxGeometry args={[0.042, 0.46, 0.034]} />
              </mesh>
              <mesh position={[0, 0.01, 0.002]} material={backFrontMat} castShadow receiveShadow>
                <planeGeometry args={[0.4, 0.42]} />
              </mesh>
              <mesh position={[0, -0.09, -0.022]} material={brassMat}>
                <boxGeometry args={[0.42, 0.014, 0.016]} />
              </mesh>
            </group>
          )}

          {chairId === 'sabha' && (
            <group position={[0, 0.23, 0]}>
              <mesh position={[0, 0, -0.014]} material={shellMat} castShadow>
                <boxGeometry args={[0.5, 0.28, 0.022]} />
              </mesh>
              <mesh position={[0, 0, 0.014]} material={seatMat} castShadow>
                <boxGeometry args={[0.47, 0.25, 0.036]} />
              </mesh>
            </group>
          )}
        </group>
      </group>

      {/* DESK-CLEARANCE PAIRING PREVIEW */}
      {pairWithDeskPreview && (
        <group position={[0, 0, 0.56]}>
          <mesh position={[0, 0.755, 0]} material={deskTeakMat} castShadow receiveShadow>
            <boxGeometry args={[1.4, 0.014, 0.62]} />
          </mesh>
          <mesh position={[0, 0.738, 0]} material={gurjanMat}>
            <boxGeometry args={[1.36, 0.02, 0.58]} />
          </mesh>
          {[-0.58, 0.58].map((lx, idx) => (
            <mesh key={idx} position={[lx, 0.365, 0.06]} material={steelMat}>
              <boxGeometry args={[0.048, 0.73, 0.048]} />
            </mesh>
          ))}
          <Html position={[0, 0.82, -0.26]} center>
            <div
              className={`px-2.5 py-1 text-[10px] font-mono-spec border whitespace-nowrap ${
                clearanceMm >= 10
                  ? 'bg-[#131210]/95 text-[#D8F3DC] border-[#9E7B42]'
                  : 'bg-[#5F1914]/95 text-white border-red-400'
              }`}
            >
              ARMREST-TO-CHAMFER CLEARANCE:{' '}
              {clearanceMm > 0 ? `+${clearanceMm} mm PASS` : `${clearanceMm} mm CONTACT`}
            </div>
          </Html>
        </group>
      )}

      {showDimensionsMm && (
        <Html position={[0, 0.04, 0.48]} center>
          <div className="px-2.5 py-0.5 bg-[#FAF8F3]/95 border border-black/15 text-[10px] font-mono-spec text-[#181614] whitespace-nowrap">
            SEAT {Math.round(seatY * 1000)} mm · DEPTH +{seatDepthMm} mm · RECLINE{' '}
            {chairId === 'sabha' ? '97° FIXED' : `${reclineDeg}° MULTIBLOCK`} · 60 mm MAKHANGLIDE
          </div>
        </Html>
      )}
    </group>
  );
};
