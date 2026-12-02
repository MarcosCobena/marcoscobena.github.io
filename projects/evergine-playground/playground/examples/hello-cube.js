// Hello cube.
// This is the code you would write in C# inside Scene.CreateScene(), with the same types and members
// (in camelCase). `scene` is the scene being built. Edit anything: the scene is rebuilt as you type.

const assets = scene.managers.assetSceneManager;
const entities = scene.managers.entityManager;

const effect = assets.load(Effect, DefaultResourcesIDs.standardEffectID);
const opaque = assets.load(RenderLayerDescription, DefaultResourcesIDs.opaqueRenderLayerID);

// Camera: drag with the right mouse button and use WASD to fly around (FreeCamera3D).
entities.add(new Entity("camera")
  .addComponent(new Transform3D({ position: new Vector3(0, 1.5, 4), localRotation: new Vector3(-0.3, 0, 0) }))
  .addComponent(new Camera3D({ backgroundColor: new Color(24, 26, 32) }))
  .addComponent(new FreeCamera3D()));

entities.add(new Entity("sun")
  .addComponent(new Transform3D({ localRotation: new Vector3(-0.9, 0.6, 0) }))
  .addComponent(new DirectionalLight({ intensity: 3, color: Color.white, isShadowEnabled: true })));

// In C#: new StandardMaterial(effect) { BaseColor = ..., ... }
const material = new StandardMaterial(effect, {
  lightingEnabled: true,
  iblEnabled: true,
  baseColor: Color.cornflowerBlue,
  metallic: 0,
  roughness: 0.4,
});
material.material.layerDescription = opaque;

entities.add(new Entity("cube")
  .addComponent(new Transform3D())
  .addComponent(new MaterialComponent({ material: material.material }))
  .addComponent(new CubeMesh({ size: 1 }))
  .addComponent(new MeshRenderer())
  .addComponent(new Spinner({ axisIncrease: new Vector3(0, 1, 0) })));
