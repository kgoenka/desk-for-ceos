import React, { useCallback, useEffect, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import {
  ContactShadows,
  Environment,
  Lightformer,
  OrbitControls,
} from '@react-three/drei';
import * as THREE from 'three';
import { Camera, Compass, Eye, Maximize2, Moon, Ruler, Sun } from 'lucide-react';
import {
  useWorkspaceStore,
  type CameraPresetId,
  type StudioLightingMood,
} from '../../store/useWorkspaceStore';

const CAMERA_PRESET_VECTORS: Record<
  CameraPresetId,
  { pos: [number, number, number]; target: [number, number, number] }
> = {
  perspective: { pos: [1.55, 1.18, 1.65], target: [0, 0.58, 0] },
  top: { pos: [0.01, 2.35, 0.01], target: [0, 0.65, 0] },
  underside: { pos: [1.25, 0.24, 1.35], target: [0, 0.66, 0] },
  macro: { pos: [0.58, 0.95, 0.64], target: [0, 0.74, 0] },
};

const CameraRig: React.FC<{
  preset: CameraPresetId;
  customScale?: number;
}> = ({ preset, customScale = 1 }) => {
  const { camera } = useThree();
  const controlsRef = useRef<any>(null);
  const desiredPos = useRef(new THREE.Vector3());
  const desiredTarget = useRef(new THREE.Vector3());
  const animating = useRef(false);

  useEffect(() => {
    const spec = CAMERA_PRESET_VECTORS[preset];
    desiredPos.current.set(
      spec.pos[0] * customScale,
      spec.pos[1] * customScale,
      spec.pos[2] * customScale
    );
    desiredTarget.current.set(spec.target[0], spec.target[1], spec.target[2]);
    animating.current = true;
  }, [preset, customScale]);

  useFrame((_, delta) => {
    if (!animating.current) return;
    const step = Math.min(1, delta * 5.5);
    camera.position.lerp(desiredPos.current, step);
    if (controlsRef.current) {
      controlsRef.current.target.lerp(desiredTarget.current, step);
      controlsRef.current.update();
    }
    if (camera.position.distanceTo(desiredPos.current) < 0.015) {
      animating.current = false;
    }
  });

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enableDamping
      dampingFactor={0.07}
      minDistance={0.32}
      maxDistance={4.8}
      maxPolarAngle={Math.PI * 0.92}
      onStart={() => {
        animating.current = false;
      }}
    />
  );
};

const ProceduralStudioLights: React.FC<{ mood: StudioLightingMood }> = ({ mood }) => {
  const config =
    mood === 'jaipur-morning'
      ? {
          keyColor: '#FFF5E4',
          fillColor: '#E6EEF8',
          rimColor: '#FFD9A0',
          ambient: 0.55,
          keyIntensity: 2.1,
        }
      : mood === 'mumbai-dusk'
        ? {
            keyColor: '#FFD199',
            fillColor: '#C5B8A5',
            rimColor: '#FFAC5E',
            ambient: 0.38,
            keyIntensity: 2.4,
          }
        : {
            keyColor: '#FFFFFF',
            fillColor: '#F3F5F8',
            rimColor: '#EAECEF',
            ambient: 0.65,
            keyIntensity: 1.95,
          };

  return (
    <>
      <ambientLight intensity={config.ambient} color={config.fillColor} />
      <directionalLight
        position={[2.8, 3.8, 2.2]}
        intensity={config.keyIntensity}
        color={config.keyColor}
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-bias={-0.0002}
      />
      <directionalLight position={[-2.4, 1.6, -1.8]} intensity={0.85} color={config.rimColor} />
      <Environment resolution={256}>
        <Lightformer
          intensity={2.2}
          color={config.keyColor}
          rotation-x={Math.PI / 2}
          position={[0, 4, -1]}
          scale={[6, 4, 1]}
        />
        <Lightformer
          intensity={1.3}
          color={config.fillColor}
          rotation-y={Math.PI / 2}
          position={[-4, 2, 0]}
          scale={[5, 2.5, 1]}
        />
        <Lightformer
          intensity={1.5}
          color={config.rimColor}
          rotation-y={-Math.PI / 2}
          position={[4, 1.8, 1]}
          scale={[4, 2, 1]}
        />
      </Environment>
    </>
  );
};

interface ExecutiveStageProps {
  children: React.ReactNode;
  stageScale?: number;
  heightClass?: string;
  compactControls?: boolean;
  onSnapshotCaptured?: (dataUrl: string) => void;
  badgeLabel?: string;
}

export const ExecutiveStage: React.FC<ExecutiveStageProps> = ({
  children,
  stageScale = 1,
  heightClass = 'h-[540px] lg:h-[640px]',
  compactControls = false,
  onSnapshotCaptured,
  badgeLabel = 'REAL-TIME 3D PBR STUDIO · 1:1 MILLIMETER CAD',
}) => {
  const glRef = useRef<THREE.WebGLRenderer | null>(null);
  const {
    lightingMood,
    setLightingMood,
    cameraPreset,
    setCameraPreset,
    showDimensionsMm,
    setShowDimensionsMm,
    showScaleProps,
    setShowScaleProps,
    darkStudioBg,
    setDarkStudioBg,
  } = useWorkspaceStore();

  const handleExportPng = useCallback(() => {
    if (!glRef.current) return;
    const dataUrl = glRef.current.domElement.toDataURL('image/png');
    if (onSnapshotCaptured) {
      onSnapshotCaptured(dataUrl);
    }
    const link = document.createElement('a');
    link.download = `desk-for-ceos-3d-proof-${Date.now()}.png`;
    link.href = dataUrl;
    link.click();
  }, [onSnapshotCaptured]);

  const bgColor = darkStudioBg ? '#131210' : '#EAE3D5';

  return (
    <div
      className={`relative w-full ${heightClass} overflow-hidden border hairline-border transition-colors duration-300`}
      style={{ backgroundColor: bgColor }}
    >
      {/* Top Studio Telemetry Bar */}
      <div className="pointer-events-none absolute top-3 left-3 right-3 z-10 flex flex-wrap items-center justify-between gap-2">
        <div
          className={`pointer-events-auto inline-flex items-center gap-2 px-3 py-1.5 text-[11px] font-mono-spec uppercase tracking-wider border ${
            darkStudioBg
              ? 'bg-[#1C1A17]/90 text-[#F5F1E8] border-white/15'
              : 'bg-[#FAF8F3]/90 text-[#181614] border-black/10'
          }`}
        >
          <span className="h-1.5 w-1.5 rounded-full bg-[#9E7B42]" />
          <span>{badgeLabel}</span>
        </div>

        {!compactControls && (
          <div className="pointer-events-auto flex flex-wrap items-center gap-1.5">
            {(
              [
                ['jaipur-morning', '01 Jaipur 5200K'],
                ['mumbai-dusk', '02 Dusk 2700K'],
                ['inspection-studio', '03 Studio 4500K'],
              ] as Array<[StudioLightingMood, string]>
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setLightingMood(id)}
                className={`px-2.5 py-1 text-[11px] font-mono-spec transition border cursor-pointer ${
                  lightingMood === id
                    ? 'bg-[#9E7B42] text-white border-[#9E7B42]'
                    : darkStudioBg
                      ? 'bg-[#1C1A17]/85 text-[#D6CFC4] border-white/15 hover:border-[#9E7B42]'
                      : 'bg-[#FAF8F3]/85 text-[#5C564E] border-black/10 hover:border-[#9E7B42]'
                }`}
              >
                {label}
              </button>
            ))}

            <button
              type="button"
              onClick={() => setDarkStudioBg(!darkStudioBg)}
              title="Toggle Limestone / Deccan Obsidian Studio"
              className={`p-1.5 border cursor-pointer ${
                darkStudioBg
                  ? 'bg-[#1C1A17]/85 text-[#F5F1E8] border-white/15'
                  : 'bg-[#FAF8F3]/85 text-[#181614] border-black/10'
              }`}
            >
              {darkStudioBg ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
            </button>
          </div>
        )}
      </div>

      {/* Three.js Canvas */}
      <Canvas
        shadows
        dpr={[1, 2]}
        camera={{ position: [1.55 * stageScale, 1.18 * stageScale, 1.65 * stageScale], fov: 36 }}
        gl={{
          preserveDrawingBuffer: true,
          antialias: true,
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.05,
        }}
        onCreated={({ gl }) => {
          glRef.current = gl;
        }}
      >
        <color attach="background" args={[bgColor]} />
        <ProceduralStudioLights mood={lightingMood} />
        <group>{children}</group>
        <ContactShadows
          position={[0, 0.001, 0]}
          opacity={darkStudioBg ? 0.65 : 0.42}
          scale={5.5}
          blur={2.1}
          far={2.2}
        />
        {/* Subtle architectural studio plinth line */}
        <gridHelper
          args={[
            4.2,
            12,
            darkStudioBg ? '#332E27' : '#D5CCB9',
            darkStudioBg ? '#221F1B' : '#DFD7C7',
          ]}
          position={[0, 0, 0]}
        />
        <CameraRig preset={cameraPreset} customScale={stageScale} />
      </Canvas>

      {/* Bottom Camera Presets & CAD Overlays Bar */}
      {!compactControls && (
        <div className="pointer-events-none absolute bottom-3 left-3 right-3 z-10 flex flex-wrap items-center justify-between gap-2">
          <div className="pointer-events-auto flex flex-wrap items-center gap-1">
            {(
              [
                ['perspective', '3/4 Perspective'],
                ['top', 'Top Plan'],
                ['underside', 'Underside Joinery'],
                ['macro', 'Macro Detail'],
              ] as Array<[CameraPresetId, string]>
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setCameraPreset(id)}
                className={`inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-mono-spec border transition cursor-pointer ${
                  cameraPreset === id
                    ? 'bg-[#181614] text-[#FAF8F3] border-[#181614]'
                    : darkStudioBg
                      ? 'bg-[#1C1A17]/85 text-[#D6CFC4] border-white/15 hover:border-[#9E7B42]'
                      : 'bg-[#FAF8F3]/90 text-[#181614] border-black/10 hover:border-[#9E7B42]'
                }`}
              >
                <Compass className="w-3 h-3 text-[#9E7B42]" />
                {label}
              </button>
            ))}
          </div>

          <div className="pointer-events-auto flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setShowDimensionsMm(!showDimensionsMm)}
              className={`inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-mono-spec border cursor-pointer ${
                showDimensionsMm
                  ? 'bg-[#9E7B42] text-white border-[#9E7B42]'
                  : 'bg-[#FAF8F3]/90 text-[#181614] border-black/10'
              }`}
            >
              <Ruler className="w-3 h-3" />
              mm CAD
            </button>
            <button
              type="button"
              onClick={() => setShowScaleProps(!showScaleProps)}
              className={`inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-mono-spec border cursor-pointer ${
                showScaleProps
                  ? 'bg-[#9E7B42] text-white border-[#9E7B42]'
                  : 'bg-[#FAF8F3]/90 text-[#181614] border-black/10'
              }`}
            >
              <Maximize2 className="w-3 h-3" />
              16&quot; Scale Props
            </button>
            <button
              type="button"
              onClick={handleExportPng}
              className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-mono-spec border bg-[#FAF8F3]/95 text-[#181614] border-black/15 hover:border-[#9E7B42] cursor-pointer"
            >
              <Camera className="w-3 h-3 text-[#9E7B42]" />
              PNG Proof
            </button>
          </div>
        </div>
      )}

      {compactControls && (
        <div className="pointer-events-none absolute bottom-2.5 right-3 z-10">
          <span className="inline-flex items-center gap-1 px-2 py-1 text-[10px] font-mono-spec bg-[#FAF8F3]/90 text-[#5C564E] border border-black/10">
            <Eye className="w-3 h-3 text-[#9E7B42]" /> Drag 360° · Scroll Zoom
          </span>
        </div>
      )}
    </div>
  );
};
