import { Html } from '@react-three/drei';
import { useEffect, useMemo, useState } from 'react';
import * as THREE from 'three';

type SizeGuide3DProps = {
  object: THREE.Object3D | null;
  tubeRadius?: number;
  webTextMesh?: THREE.Mesh | null;
  color?: string;
  yOffset?: number;
  arc?: number;
  sizeData?: {
    sizeMinLength: string | null;
    sizeMaxLength: string | null;
    width: string | null;
  } | null;
  isVisible: boolean;
};

export const SizeGuide3D = ({
  object,
  tubeRadius = 0.02,
  webTextMesh,
  color = '#86a69e',
  yOffset = 1,
  arc = 5.5,
  sizeData,
  isVisible,
}: SizeGuide3DProps) => {
  const [data, setData] = useState<{
    geometry: THREE.TorusGeometry;
    position: THREE.Vector3;
    radius: number;
    box: THREE.Box3;
    width: number;
    tubeRadius: number;
  } | null>(null);

  useEffect(() => {
    if (!object) return;

    let raf = 0;

    const build = () => {
      object.updateWorldMatrix(true, true);

      const box = new THREE.Box3().setFromObject(object);

      if (box.isEmpty()) {
        raf = requestAnimationFrame(build);
        return;
      }

      const center = new THREE.Vector3();
      const size = new THREE.Vector3();

      box.getCenter(center);
      box.getSize(size);

      const radius = Math.max(size.x, size.z) * 0.55;

      const referenceRadius = 59;
      const scaledTubeRadius = tubeRadius * (radius / referenceRadius);

      const geometry = new THREE.TorusGeometry(
        radius,
        scaledTubeRadius,
        16,
        100,
        arc,
      );

      setData({
        box: box.clone(),
        geometry,
        position: new THREE.Vector3(center.x, box.max.y + yOffset, center.z),
        radius,
        tubeRadius: scaledTubeRadius,
        width: box.max.y - box.min.y,
      });
    };

    build();

    return () => {
      cancelAnimationFrame(raf);
    };
  }, [object, webTextMesh, tubeRadius, yOffset, arc]);

  const torusData = useMemo(() => {
    if (!data) return null;

    const referenceArc = 5;

    // Keep gap centered at -Z
    const gapOffset = -(arc - referenceArc) / 2;

    const ringRotationZ = -Math.PI / 3.5 + gapOffset;

    const arrowRadius = data.tubeRadius * 4;
    const arrowHeight = data.tubeRadius * 16;

    const startAngle = 0;
    const endAngle = arc;

    const startRotationZ = startAngle + Math.PI;
    const endRotationZ = endAngle;

    // Direction cone points
    const startDirection = new THREE.Vector3(
      Math.cos(startRotationZ - Math.PI / 2),
      Math.sin(startRotationZ - Math.PI / 2),
      0,
    );

    const endDirection = new THREE.Vector3(
      Math.cos(endRotationZ - Math.PI / 2),
      Math.sin(endRotationZ - Math.PI / 2),
      0,
    );

    // Ring edge points
    const startEdge = new THREE.Vector3(
      data.radius * Math.cos(startAngle),
      data.radius * Math.sin(startAngle),
      0,
    );

    const endEdge = new THREE.Vector3(
      data.radius * Math.cos(endAngle),
      data.radius * Math.sin(endAngle),
      0,
    );

    // Shift cone center backwards
    // so tip touches edge
    const startPos = startEdge
      .clone()
      .sub(startDirection.multiplyScalar(arrowHeight / 2));

    const endPos = endEdge
      .clone()
      .sub(endDirection.multiplyScalar(arrowHeight / 2));

    // Center of missing gap
    const gapCenterAngle = endAngle + (Math.PI * 2 - arc) / 2;

    const labelRadius = data.radius;

    const labelPos = new THREE.Vector3(
      labelRadius * Math.cos(gapCenterAngle),
      labelRadius * Math.sin(gapCenterAngle),
      0,
    );

    return {
      arrowHeight,
      arrowRadius,
      endPos,
      endRotationZ,
      labelPos,
      ringRotationZ,
      startPos,
      startRotationZ,
    };
  }, [data, arc]);

  /**
   * Width Measurement Data
   */
  const widthMeasureData = useMemo(() => {
    if (!data) return null;

    const box = data.box;

    const lineRadius = data.tubeRadius * 0.45;
    const sphereRadius = data.tubeRadius * 2;

    // x is exactly the max x of the torus/arc ring
    const x = data.position.x + data.radius + data.tubeRadius;

    const centerZ = (box.min.z + box.max.z) / 2;

    const productTopY = box.max.y;
    const productBottomY = box.min.y;

    const height = productTopY - productBottomY;

    /**
     * Move sphere centers inward
     * so total height including
     * spheres matches product
     */
    const topY = productTopY - sphereRadius;

    const bottomY = productBottomY + sphereRadius;

    const centerY = (topY + bottomY) / 2;

    const lineHeight = Math.max(height - sphereRadius * 2, 0.001);

    return {
      bottomY,
      centerY,
      centerZ,
      height: lineHeight,
      lineRadius,
      sphereRadius,
      topY,
      x,
    };
  }, [data]);

  const htmlScale = useMemo(() => {
    if (!data) return 4;

    /**
     * Radius of smallest product
     */
    const referenceRadius = 59;

    /**
     * Desired scale for
     * smallest product
     */
    const baseScale = 4;

    const scale = baseScale * (data.radius / referenceRadius);

    // Increased upper clamp limit from 8 to 16 to allow the label to scale
    // properly for larger products where the camera zooms further out.
    return THREE.MathUtils.clamp(scale, 3.2, 16);
  }, [data]);

  if (!data || !torusData) return null;

  return (
    <group visible={isVisible}>
      {/* Diameter Ring */}
      <mesh
        geometry={data.geometry}
        position={data.position}
        rotation={[Math.PI / 2, 0, torusData.ringRotationZ]}>
        <meshBasicMaterial color={color} />

        {/* Start Arrow */}
        <mesh
          position={torusData.startPos}
          rotation={[0, 0, torusData.startRotationZ]}>
          <coneGeometry
            args={[torusData.arrowRadius, torusData.arrowHeight, 3]}
          />
          <meshBasicMaterial color={color} />
        </mesh>

        {/* End Arrow */}
        <mesh
          position={torusData.endPos}
          rotation={[0, 0, torusData.endRotationZ]}>
          <coneGeometry
            args={[torusData.arrowRadius, torusData.arrowHeight, 3]}
          />
          <meshBasicMaterial color={color} />
        </mesh>

        {/* Hidden mesh for Diameter Label bounding box */}
        <mesh position={torusData.labelPos}>
          <sphereGeometry args={[htmlScale * 1.2, 8, 8]} />
          <meshBasicMaterial visible={false} />
        </mesh>

        {/* Diameter Label */}
        <Html
          position={torusData.labelPos}
          scale={htmlScale}
          transform
          sprite
          zIndexRange={[0, 0]}
          distanceFactor={8}>
          <div
            style={{
              background: 'var(--color-pink)',
              border: '2px solid var(--color-pink)',
              borderRadius: '18px',
              boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
              color: 'var(--color-white)',
              display: isVisible ? 'block' : 'none',
              fontFamily: 'var(--font-roboto)',
              fontSize: '40px',
              fontWeight: 700,
              padding: '14px 28px',
              pointerEvents: 'none',
              whiteSpace: 'nowrap',
            }}>
            Length:{' '}
            {sizeData?.sizeMinLength && sizeData?.sizeMaxLength
              ? `${sizeData.sizeMinLength} - ${sizeData.sizeMaxLength}`
              : 'N/A'}
          </div>
        </Html>
      </mesh>

      {/* Width Indicator */}
      {widthMeasureData && (
        <group>
          {/* Vertical line */}
          <mesh
            position={[
              widthMeasureData.x,
              widthMeasureData.centerY,
              widthMeasureData.centerZ,
            ]}>
            <cylinderGeometry
              args={[
                widthMeasureData.lineRadius,
                widthMeasureData.lineRadius,
                widthMeasureData.height,
                12,
              ]}
            />
            <meshBasicMaterial color={color} />
          </mesh>

          {/* Top sphere */}
          <mesh
            position={[
              widthMeasureData.x,
              widthMeasureData.topY,
              widthMeasureData.centerZ,
            ]}>
            <sphereGeometry args={[widthMeasureData.sphereRadius, 16, 16]} />
            <meshBasicMaterial color={color} />
          </mesh>

          {/* Bottom sphere */}
          <mesh
            position={[
              widthMeasureData.x,
              widthMeasureData.bottomY,
              widthMeasureData.centerZ,
            ]}>
            <sphereGeometry args={[widthMeasureData.sphereRadius, 16, 16]} />
            <meshBasicMaterial color={color} />
          </mesh>

          {/* Hidden mesh for Width Label bounding box */}
          <mesh
            position={[
              widthMeasureData.x + data.tubeRadius * 2 + htmlScale * 2,
              widthMeasureData.centerY,
              widthMeasureData.centerZ,
            ]}>
            <sphereGeometry args={[htmlScale * 1.2, 8, 8]} />
            <meshBasicMaterial visible={false} />
          </mesh>

          {/* Width Label */}
          <Html
            position={[
              widthMeasureData.x + data.tubeRadius * 2 + htmlScale * 2,
              widthMeasureData.centerY,
              widthMeasureData.centerZ,
            ]}
            scale={htmlScale}
            transform
            sprite
            zIndexRange={[0, 0]}
            distanceFactor={8}>
            <div
              style={{
                background: 'var(--color-pink)',
                border: '2px solid var(--color-pink)',
                borderRadius: '18px',
                boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
                color: 'var(--color-white)',
                display: isVisible ? 'block' : 'none',
                fontFamily: 'var(--font-roboto)',
                fontSize: '40px',
                fontWeight: 700,
                padding: '14px 24px',
                pointerEvents: 'none',
                textAlign: 'center',
                whiteSpace: 'nowrap',
              }}>
              Width:
              <br />
              {sizeData?.width ?? 'N/A'}
            </div>
          </Html>
        </group>
      )}
    </group>
  );
};
