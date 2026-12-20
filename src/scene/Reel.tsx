import { useFrame } from '@react-three/fiber';
import { useRef } from 'react';
import { Group } from 'three';
import { smooth, story } from '../story';
import { characterState } from './Character';
import { PINK } from './paint';

/** The charkha: a wooden reel wound with string, held in his right hand. */
export function Reel() {
  const ref = useRef<Group>(null);
  const spin = useRef<Group>(null);
  useFrame((_, dt) => {
    const s = story.now, g = ref.current;
    if (!g || !spin.current) return;
    g.visible = s < 0.86 || s > 2.0;
    const give = smooth(6.05, 6.3, s);
    g.position.copy(characterState.handR);
    g.rotation.set(0, characterState.heading + 0.12, 0.05 + give * 0.06);
    spin.current.rotation.x += dt * (story.fold < 1 ? 14 * smooth(0.7, 0.85, story.fold) : 0.25 + Math.abs(story.target - s) * 60);
  });
  return (
    <group ref={ref} name="reel">
      <group ref={spin} rotation={[0, 0, 0]}>
        <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[0.011, 0.011, 0.42, 12]} />
          <meshStandardMaterial color="#b98a55" roughness={0.7} />
        </mesh>
        <mesh position={[-0.125, 0, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[0.047, 0.047, 0.12, 24]} />
          <meshStandardMaterial color={PINK} roughness={0.85} />
        </mesh>
        {[-0.19, -0.06].map((x) => (
          <mesh key={x} position={[x, 0, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
            <cylinderGeometry args={[0.072, 0.072, 0.012, 8]} />
            <meshStandardMaterial color="#d3a873" roughness={0.65} flatShading />
          </mesh>
        ))}
      </group>
    </group>
  );
}
