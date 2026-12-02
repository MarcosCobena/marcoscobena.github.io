// Declarations for the editor's completion. They cover the common part of the API; every other public C#
// member is reachable too, in camelCase, even when it is not listed here.

declare class Vector2 {
  constructor(x?: number, y?: number);
  x: number; y: number;
  static readonly zero: Vector2; static readonly one: Vector2;
  add(v: Vector2): Vector2; subtract(v: Vector2): Vector2; scale(s: number): Vector2; length(): number; clone(): Vector2;
}

declare class Vector3 {
  constructor(x?: number, y?: number, z?: number);
  x: number; y: number; z: number;
  static readonly zero: Vector3; static readonly one: Vector3;
  static readonly up: Vector3; static readonly down: Vector3; static readonly right: Vector3; static readonly left: Vector3;
  static readonly forward: Vector3; static readonly backward: Vector3;
  static lerp(a: Vector3, b: Vector3, t: number): Vector3;
  static dot(a: Vector3, b: Vector3): number;
  static cross(a: Vector3, b: Vector3): Vector3;
  static distance(a: Vector3, b: Vector3): number;
  add(v: Vector3): Vector3; subtract(v: Vector3): Vector3; scale(s: number): Vector3; multiply(v: Vector3): Vector3;
  length(): number; normalize(): Vector3; clone(): Vector3;
}

declare class Vector4 {
  constructor(x?: number, y?: number, z?: number, w?: number);
  x: number; y: number; z: number; w: number;
}

declare class Quaternion {
  constructor(x?: number, y?: number, z?: number, w?: number);
  x: number; y: number; z: number; w: number;
  static readonly identity: Quaternion;
  static createFromYawPitchRoll(yaw: number, pitch: number, roll: number): Quaternion;
  static createFromAxisAngle(axis: Vector3, angle: number): Quaternion;
  multiply(q: Quaternion): Quaternion;
}

declare class Color {
  /** Channels from 0 to 255. */
  constructor(r?: number, g?: number, b?: number, a?: number);
  r: number; g: number; b: number; a: number;
  static fromHex(hex: string): Color;
  static lerp(a: Color, b: Color, t: number): Color;
  static readonly white: Color; static readonly black: Color; static readonly red: Color; static readonly green: Color;
  static readonly lime: Color; static readonly blue: Color; static readonly yellow: Color; static readonly cyan: Color;
  static readonly magenta: Color; static readonly gray: Color; static readonly orange: Color; static readonly purple: Color;
  static readonly cornflowerBlue: Color; static readonly transparent: Color;
}

/** Any engine type: `Entity`, `Transform3D`... A type is also what generic methods take, e.g. `findComponent(Transform3D)`. */
declare type EngineType<T> = { new (...args: any[]): T; [staticMember: string]: any };

interface EngineObject { [member: string]: any; }

interface Component extends EngineObject {
  readonly owner: Entity;
  isEnabled: boolean;
}

interface Entity extends EngineObject {
  name: string;
  tag: string;
  isEnabled: boolean;
  readonly parent: Entity;
  readonly childEntities: Entity[];
  readonly components: Component[];
  addComponent(component: Component | Behavior): Entity;
  removeComponent(component: Component | Behavior): Entity;
  addChild(entity: Entity): Entity;
  removeChild(entity: Entity): Entity;
  findChild(name: string, isRecursive?: boolean): Entity;
  findComponent<T>(type: EngineType<T>, isExactType?: boolean, tag?: string): T;
  findComponentInChildren<T>(type: EngineType<T>): T;
}

interface Transform3D extends Component {
  position: Vector3; localPosition: Vector3;
  rotation: Vector3; localRotation: Vector3;
  orientation: Quaternion; localOrientation: Quaternion;
  scale: Vector3; localScale: Vector3;
  lookAt(target: Vector3, up?: Vector3): void;
}

interface Camera3D extends Component {
  backgroundColor: Color;
  fieldOfView: number;
  nearPlane: number;
  farPlane: number;
}

interface FreeCamera3D extends Component { moveSpeed: number; rotationSpeed: number; mouseSensitivity: number; }
interface Light extends Component { color: Color; intensity: number; isShadowEnabled: boolean; }
interface DirectionalLight extends Light { }
interface PointLight extends Light { lightRange: number; }
interface SpotLight extends Light { lightRange: number; }
interface MaterialComponent extends Component { material: Material; }
interface MeshRenderer extends Component { }
interface CubeMesh extends Component { size: number; }
interface SphereMesh extends Component { diameter: number; tessellation: number; }
interface PlaneMesh extends Component { }
interface CylinderMesh extends Component { }
interface ConeMesh extends Component { }
interface CapsuleMesh extends Component { }
interface TorusMesh extends Component { }
interface TeapotMesh extends Component { }
interface PyramidMesh extends Component { }
interface Spinner extends Component { axisIncrease: Vector3; }
interface Material extends EngineObject { layerDescription: RenderLayerDescription; }
interface Effect extends EngineObject { }
interface RenderLayerDescription extends EngineObject { }

interface StandardMaterial extends EngineObject {
  readonly material: Material;
  baseColor: Color;
  metallic: number;
  roughness: number;
  lightingEnabled: boolean;
  iblEnabled: boolean;
  alpha: number;
}

interface EntityManager extends EngineObject {
  add(entity: Entity): void;
  remove(entity: Entity): void;
  find(entityPath: string): Entity;
  findAllByTag(tag: string): Entity[];
}

interface AssetSceneManager extends EngineObject {
  load<T>(type: EngineType<T>, id: string): T;
}

interface SceneManagers extends EngineObject {
  readonly entityManager: EntityManager;
  readonly assetSceneManager: AssetSceneManager;
  findManager<T>(type: EngineType<T>): T;
}

interface Scene extends EngineObject {
  readonly managers: SceneManagers;
}

/** Per-frame logic written in JavaScript, like C#'s Behavior. */
declare class Behavior {
  /** The entity it was added to. */
  readonly owner: Entity;
  isEnabled: boolean;
  /** The engine-side component, for any other member. */
  readonly engine: Component;
  onAttached?(): void;
  onActivated?(): void;
  start?(): void;
  /** Called every frame with the seconds since the previous one. */
  update?(seconds: number): void;
  onDeactivated?(): void;
  onDetached?(): void;
}

declare const Entity: EngineType<Entity>;
declare const Transform3D: EngineType<Transform3D>;
declare const Camera3D: EngineType<Camera3D>;
declare const FreeCamera3D: EngineType<FreeCamera3D>;
declare const DirectionalLight: EngineType<DirectionalLight>;
declare const PointLight: EngineType<PointLight>;
declare const SpotLight: EngineType<SpotLight>;
declare const MaterialComponent: EngineType<MaterialComponent>;
declare const MeshRenderer: EngineType<MeshRenderer>;
declare const CubeMesh: EngineType<CubeMesh>;
declare const SphereMesh: EngineType<SphereMesh>;
declare const PlaneMesh: EngineType<PlaneMesh>;
declare const CylinderMesh: EngineType<CylinderMesh>;
declare const ConeMesh: EngineType<ConeMesh>;
declare const CapsuleMesh: EngineType<CapsuleMesh>;
declare const TorusMesh: EngineType<TorusMesh>;
declare const TeapotMesh: EngineType<TeapotMesh>;
declare const PyramidMesh: EngineType<PyramidMesh>;
declare const Spinner: EngineType<Spinner>;
declare const StandardMaterial: EngineType<StandardMaterial>;
declare const Material: EngineType<Material>;
declare const Effect: EngineType<Effect>;
declare const RenderLayerDescription: EngineType<RenderLayerDescription>;
declare const DefaultResourcesIDs: {
  readonly standardEffectID: string;
  readonly defaultMaterialID: string;
  readonly opaqueRenderLayerID: string;
  readonly alphaRenderLayerID: string;
  readonly additiveRenderLayerID: string;
  [id: string]: string;
};
declare const MathHelper: { [member: string]: any };

/** The scene being built. */
declare const scene: Scene;

declare const Evergine: {
  /** Any engine type by its full or short name, e.g. Evergine.type("Evergine.Components.Graphics3D.TorusMesh"). */
  type<T = EngineObject>(name: string): EngineType<T>;
};
