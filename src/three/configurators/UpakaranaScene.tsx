import React, { useMemo } from 'react';
import { Html } from '@react-three/drei';
import { useWorkspaceStore } from '../../store/useWorkspaceStore';
import { getPbrMaterial } from '../materials/pbrMaterials';
import { ChatushModuleMesh } from '../meshes/DeskModules3D';

export const UpakaranaScene: React.FC = () => {
  const { upakarana, showDimensionsMm } = useWorkspaceStore();
  const {
    mode,
    inspectedModule,
    inspectedMaterial,
    vidyutOpen,
    chakraAngleDeg,
    undersideCutaway,
    cockpit,
  } = upakarana;

  const deskMat = useMemo(
    () => getPbrMaterial(cockpit.deskSurface, [1.2, 0.7]),
    [cockpit.deskSurface]
  );
  const gurjanMat = useMemo(() => getPbrMaterial('gurjan-ply'), []);
  const leatherMat = useMemo(
    () => getPbrMaterial(cockpit.aasanaLeather),
    [cockpit.aasanaLeather]
  );
  const teakMat = useMemo(() => getPbrMaterial('cp-teak', [1.4, 0.4]), []);
  const sheeshamMat = useMemo(() => getPbrMaterial('sheesham'), []);
  const brassMat = useMemo(() => getPbrMaterial('moradabad-brass'), []);
  const steelMat = useMemo(() => getPbrMaterial('deccan-steel'), []);
  const cottonMat = useMemo(() => getPbrMaterial('kala-cotton'), []);
  const corkMat = useMemo(() => getPbrMaterial('nilgiri-cork'), []);
  const quartzMat = useMemo(() => getPbrMaterial('frosted-quartz'), []);
  const woolMat = useMemo(() => getPbrMaterial('bhadohi-wool'), []);

  if (mode === 'macro-module') {
    return (
      <group position={[0, 0.62, 0]} scale={[2.45, 2.45, 2.45]}>
        <group rotation={[undersideCutaway ? Math.PI * 0.85 : 0, 0, 0]}>
          <ChatushModuleMesh
            moduleId={inspectedModule}
            materialId={inspectedMaterial}
            vidyutOpen={vidyutOpen}
            chakraAngleDeg={chakraAngleDeg}
            showUndersideCutaway={undersideCutaway}
          />
        </group>
        {showDimensionsMm && (
          <Html position={[0, -0.08, 0.22]} center>
            <div className="px-2.5 py-1 bg-[#FAF8F3]/95 border border-black/15 text-[10px] font-mono-spec text-[#181614] whitespace-nowrap">
              350 × 350 × 42 mm · 21-Ply IS:710 Gurjan Core · ±0.15 mm 5-Axis CNC
            </div>
          </Html>
        )}
      </group>
    );
  }

  const deskY = 0.75;
  return (
    <group>
      {/* Optional Bhadohi 120 x 150 cm Hand-Tufted Wool & Natural Rubber Floor Mat */}
      {cockpit.bhadohiMat && (
        <mesh position={[0, 0.004, 0.36]} material={woolMat} receiveShadow>
          <boxGeometry args={[1.5, 0.005, 1.2]} />
        </mesh>
      )}

      {/* Reference Executive Desk Surface */}
      <mesh position={[0, deskY, 0]} material={deskMat} castShadow receiveShadow>
        <boxGeometry args={[1.65, 0.016, 0.8]} />
      </mesh>
      <mesh position={[0, deskY - 0.016, 0]} material={gurjanMat} castShadow>
        <boxGeometry args={[1.61, 0.02, 0.76]} />
      </mesh>
      {[-0.68, 0.68].map((lx, idx) => (
        <mesh key={idx} position={[lx, deskY / 2 - 0.01, 0]} material={steelMat} castShadow>
          <boxGeometry args={[0.055, deskY - 0.02, 0.56]} />
        </mesh>
      ))}

      {/* 1. Aasana Magnetic Kanpur Saddle-Leather Blotter */}
      {cockpit.aasana && (
        <group position={[0, deskY + 0.011, 0.13]}>
          <mesh material={steelMat}>
            <boxGeometry args={[0.9, 0.002, 0.45]} />
          </mesh>
          <mesh position={[0, 0.0025, 0]} material={leatherMat} castShadow receiveShadow>
            <boxGeometry args={[0.896, 0.0035, 0.446]} />
          </mesh>
        </group>
      )}

      {/* 2. Setu 120 cm Cockpit Monitor Riser & CRI 97+ Task Light Spine */}
      {cockpit.setu && (
        <group position={[0, deskY + 0.01, -0.23]}>
          <mesh position={[0, 0.108, 0]} material={teakMat} castShadow receiveShadow>
            <boxGeometry args={[1.2, 0.018, 0.24]} />
          </mesh>
          {[-0.46, 0.46].map((px, i) => (
            <mesh key={i} position={[px, 0.052, 0]} material={brassMat} castShadow>
              <cylinderGeometry args={[0.016, 0.02, 0.1, 20]} />
            </mesh>
          ))}
          <mesh position={[0, 0.097, 0.09]} material={brassMat}>
            <boxGeometry args={[0.96, 0.005, 0.012]} />
          </mesh>
          <pointLight
            position={[0, 0.085, 0.1]}
            intensity={0.85}
            distance={0.95}
            color={cockpit.setuKelvin === 2700 ? '#FFC987' : '#F4F7FF'}
          />
        </group>
      )}

      {/* 3. Bahu Articulated Gas-Spring Monitor Arm */}
      {cockpit.bahu !== 'none' && (
        <group position={[0, deskY + 0.01, -0.37]}>
          <mesh position={[0, 0.14, 0]} material={steelMat} castShadow>
            <cylinderGeometry args={[0.022, 0.026, 0.28, 20]} />
          </mesh>
          <mesh position={[0, 0.19, 0]} material={brassMat}>
            <cylinderGeometry args={[0.025, 0.025, 0.022, 20]} />
          </mesh>
          {cockpit.bahu === 'single' ? (
            <mesh position={[0, 0.34, 0.11]} material={steelMat} castShadow>
              <boxGeometry args={[0.68, 0.39, 0.018]} />
            </mesh>
          ) : (
            <>
              <mesh
                position={[-0.34, 0.33, 0.12]}
                rotation={[0, 0.12, 0]}
                material={steelMat}
                castShadow
              >
                <boxGeometry args={[0.6, 0.35, 0.018]} />
              </mesh>
              <mesh
                position={[0.34, 0.33, 0.12]}
                rotation={[0, -0.12, 0]}
                material={steelMat}
                castShadow
              >
                <boxGeometry args={[0.6, 0.35, 0.018]} />
              </mesh>
            </>
          )}
        </group>
      )}

      {/* 4. Kosh Solid Brass & Sheesham EDC Valet Block */}
      {cockpit.kosh && (
        <group position={[0.56, deskY + 0.024, 0.12]}>
          <mesh material={sheeshamMat} castShadow>
            <boxGeometry args={[0.24, 0.032, 0.11]} />
          </mesh>
          <mesh position={[-0.06, 0.019, 0]} material={brassMat}>
            <boxGeometry args={[0.09, 0.008, 0.08]} />
          </mesh>
        </group>
      )}

      {/* 5. Gupti Under-Chassis Slim Lockable Drawer */}
      {cockpit.gupti && (
        <group position={[0.28, deskY - 0.048, 0.25]}>
          <mesh material={steelMat} castShadow>
            <boxGeometry args={[0.52, 0.048, 0.32]} />
          </mesh>
          <mesh position={[0, 0, 0.162]} material={brassMat}>
            <boxGeometry args={[0.09, 0.008, 0.006]} />
          </mesh>
        </group>
      )}

      {/* 6. Jhula Under-Desk Cable Hammock */}
      {cockpit.jhula && (
        <mesh position={[-0.18, deskY - 0.08, -0.22]} material={cottonMat}>
          <boxGeometry args={[0.76, 0.045, 0.2]} />
        </mesh>
      )}

      {/* 7. Stambha Headphone Stanchion */}
      {cockpit.stambha && (
        <group position={[-0.66, deskY + 0.01, -0.18]}>
          <mesh position={[0, 0.12, 0]} material={brassMat} castShadow>
            <cylinderGeometry args={[0.008, 0.012, 0.24, 18]} />
          </mesh>
          <mesh position={[0, 0.23, 0.025]} rotation={[Math.PI / 2, 0, 0]} material={brassMat}>
            <cylinderGeometry args={[0.016, 0.016, 0.06, 18]} />
          </mesh>
        </group>
      )}

      {/* 8. Kosha-CPU Suspended Workstation Tower Sling */}
      {cockpit.koshaCpu && (
        <group position={[0.54, deskY - 0.24, -0.05]}>
          <mesh material={steelMat} castShadow>
            <boxGeometry args={[0.21, 0.41, 0.44]} />
          </mesh>
          <mesh position={[0, -0.02, 0]} material={leatherMat}>
            <boxGeometry args={[0.225, 0.36, 0.12]} />
          </mesh>
        </group>
      )}

      {/* 9. Prabha Detachable Rear Tilting Frosted-Quartz Halo Bar */}
      {cockpit.prabha && (
        <group position={[0, deskY + 0.024, -0.38]}>
          <mesh material={quartzMat}>
            <boxGeometry args={[0.88, 0.014, 0.018]} />
          </mesh>
          <pointLight position={[0, 0.09, -0.05]} intensity={0.95} distance={1.3} color="#FFDCA8" />
        </group>
      )}

      {/* 10. Chashak Swivel Brass & Nilgiri Cork Chai/Coffee Ring */}
      {cockpit.chashak && (
        <group position={[0.68, deskY - 0.014, 0.44]}>
          <mesh material={brassMat} castShadow>
            <torusGeometry args={[0.048, 0.0055, 14, 28]} />
          </mesh>
          <mesh position={[0, -0.012, 0]} material={corkMat}>
            <cylinderGeometry args={[0.043, 0.04, 0.026, 20, 1, true]} />
          </mesh>
        </group>
      )}

      {/* 11. Vistar-Tray 50–95 cm Telescopic Surge Cradle */}
      {cockpit.vistarTray && (
        <mesh position={[0.26, deskY - 0.088, -0.26]} material={steelMat}>
          <boxGeometry args={[0.72, 0.042, 0.14]} />
        </mesh>
      )}
    </group>
  );
};
