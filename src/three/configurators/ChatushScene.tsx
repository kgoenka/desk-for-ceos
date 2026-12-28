import React, { useMemo } from 'react';
import { Html } from '@react-three/drei';
import { useWorkspaceStore } from '../../store/useWorkspaceStore';
import { getPbrMaterial } from '../materials/pbrMaterials';
import { ChatushModuleMesh, ScaleReferenceProps } from '../meshes/DeskModules3D';

export const ChatushScene: React.FC = () => {
  const { chatush, selectChatushTile, showDimensionsMm, showScaleProps } = useWorkspaceStore();
  const { tiles, legSystem, explodedXray, selectedTileIndex, setId } = chatush;

  const teakMat = useMemo(() => getPbrMaterial('cp-teak', [1, 3]), []);
  const steelMat = useMemo(() => getPbrMaterial('deccan-steel'), []);
  const brassMat = useMemo(() => getPbrMaterial('moradabad-brass'), []);
  const aluMat = useMemo(() => getPbrMaterial('brushed-alu'), []);

  const deskY = 0.75;
  const tileStep = 0.35;
  const explodeSpread = explodedXray ? 0.065 : 0;
  const chassisDrop = explodedXray ? -0.11 : 0;

  // Compute bounding box for legs & CAD dimensions
  const bounds = useMemo(() => {
    const xs = tiles.map((t) => t.gx * tileStep);
    const zs = tiles.map((t) => t.gz * tileStep);
    const minX = Math.min(...xs) - 0.175;
    const maxX = Math.max(...xs) + 0.175;
    const minZ = Math.min(...zs) - 0.175;
    const maxZ = Math.max(...zs) + 0.175;
    return {
      minX,
      maxX,
      minZ,
      maxZ,
      widthM: maxX - minX,
      depthM: maxZ - minZ,
    };
  }, [tiles]);

  const legPositions = useMemo(() => {
    const inset = 0.11;
    const base: Array<[number, number]> = [
      [bounds.minX + inset, bounds.minZ + inset],
      [bounds.maxX - inset, bounds.minZ + inset],
      [bounds.minX + inset, bounds.maxZ - inset],
      [bounds.maxX - inset, bounds.maxZ - inset],
    ];
    if (setId === 'l-command') {
      return [
        [bounds.minX + inset, bounds.minZ + inset],
        [bounds.maxX - inset, bounds.minZ + inset],
        [bounds.minX + inset, -0.08],
        [0.08, bounds.maxZ - inset],
        [bounds.maxX - inset, bounds.maxZ - inset],
      ] as Array<[number, number]>;
    }
    return base;
  }, [bounds, setId]);

  return (
    <group>
      {/* Interlocking 350 x 350 x 42 mm Chatush Modules */}
      {tiles.map((tile) => {
        const px = tile.gx * (tileStep + explodeSpread);
        const pz = tile.gz * (tileStep + explodeSpread);
        const py = deskY + (explodedXray ? 0.045 : 0);
        return (
          <ChatushModuleMesh
            key={tile.index}
            moduleId={tile.moduleId}
            materialId={tile.materialId}
            position={[px, py, pz]}
            selected={selectedTileIndex === tile.index}
            onClick={() => selectChatushTile(tile.index)}
            vidyutOpen
          />
        );
      })}

      {/* Exposed Jamnagar C36000 Brass M6 Coupler Rods & Jindal SS316L Dowels in Exploded X-Ray Mode */}
      {explodedXray &&
        tiles.slice(0, -1).map((tile, idx) => {
          const px = tile.gx * (tileStep + explodeSpread);
          const pz = tile.gz * (tileStep + explodeSpread);
          return (
            <group key={`coupler-${idx}`} position={[px + 0.195, deskY + 0.04, pz]}>
              <mesh rotation={[0, 0, Math.PI / 2]} material={brassMat}>
                <cylinderGeometry args={[0.005, 0.005, 0.048, 14]} />
              </mesh>
              <mesh position={[0, 0, 0.05]} rotation={[0, 0, Math.PI / 2]} material={aluMat}>
                <cylinderGeometry args={[0.0038, 0.0038, 0.042, 12]} />
              </mesh>
            </group>
          );
        })}

      {explodedXray && (
        <Html position={[0, deskY + 0.15, 0]} center>
          <div className="px-3 py-1.5 bg-[#131210]/95 text-[#FAF8F3] border border-[#9E7B42] text-[11px] font-mono-spec whitespace-nowrap shadow-lg">
            X-RAY · Jamnagar Brass M6 Couplers + Jindal SS316L Dowels + 40×25×3 mm Tata Steel Rails
          </div>
        </Html>
      )}

      {/* 40 x 25 x 3 mm Tata Structura Deccan-Charcoal Under-Chassis Frame */}
      <group position={[0, deskY - 0.036 + chassisDrop, 0]}>
        <mesh
          position={[0, 0, bounds.minZ + 0.13]}
          material={steelMat}
          castShadow
        >
          <boxGeometry args={[bounds.widthM - 0.16, 0.038, 0.026]} />
        </mesh>
        <mesh
          position={[0, 0, setId === 'l-command' ? -0.14 : bounds.maxZ - 0.13]}
          material={steelMat}
          castShadow
        >
          <boxGeometry args={[bounds.widthM - 0.16, 0.038, 0.026]} />
        </mesh>

        {/* Legs */}
        {legPositions.map(([lx, lz], i) => (
          <group key={i} position={[lx, -(deskY - 0.036) / 2, lz]}>
            {legSystem === 'teak-tapered' ? (
              <>
                <mesh material={teakMat} castShadow>
                  <cylinderGeometry args={[0.029, 0.019, deskY - 0.04, 20]} />
                </mesh>
                {/* Solid Moradabad brass leveling foot */}
                <mesh position={[0, -(deskY - 0.04) / 2 + 0.014, 0]} material={brassMat}>
                  <cylinderGeometry args={[0.0195, 0.018, 0.028, 20]} />
                </mesh>
              </>
            ) : legSystem === 'deccan-steel' ? (
              <>
                <mesh material={steelMat} castShadow>
                  <boxGeometry args={[0.045, deskY - 0.04, 0.045]} />
                </mesh>
                <mesh position={[0, -(deskY - 0.04) / 2 + 0.01, 0]} material={brassMat}>
                  <boxGeometry args={[0.048, 0.02, 0.048]} />
                </mesh>
              </>
            ) : (
              /* Dual-Stage Motorized Sit-Stand Columns */
              <>
                <mesh material={steelMat} castShadow>
                  <boxGeometry args={[0.068, deskY - 0.04, 0.068]} />
                </mesh>
                <mesh position={[0, -(deskY - 0.04) / 2 + 0.012, 0]} material={steelMat}>
                  <boxGeometry args={[0.12, 0.022, 0.42]} />
                </mesh>
              </>
            )}
          </group>
        ))}
      </group>

      {/* Optional 16" Laptop Scale Props */}
      {showScaleProps && <ScaleReferenceProps deskY={deskY + 0.022 + (explodedXray ? 0.045 : 0)} />}

      {/* Millimeter CAD Dimension Overlays */}
      {showDimensionsMm && (
        <>
          <Html position={[0, 0.04, bounds.maxZ + 0.14]} center>
            <div className="px-2 py-0.5 bg-[#FAF8F3]/95 border border-black/15 text-[10px] font-mono-spec text-[#181614] whitespace-nowrap">
              {Math.round(bounds.widthM * 1000)} mm ({tiles.length} × 350 mm Chatush Grid)
            </div>
          </Html>
          <Html position={[bounds.maxX + 0.14, 0.04, 0]} center>
            <div className="px-2 py-0.5 bg-[#FAF8F3]/95 border border-black/15 text-[10px] font-mono-spec text-[#181614] whitespace-nowrap">
              {Math.round(bounds.depthM * 1000)} mm × 750 mm H
            </div>
          </Html>
        </>
      )}
    </group>
  );
};
