// Materials and lights.
// A row of spheres from smooth to rough, a second one from dielectric to metal, and a point light in orange.

const assets = scene.managers.assetSceneManager;
const entities = scene.managers.entityManager;
const effect = assets.load(Effect, DefaultResourcesIDs.standardEffectID);
const opaque = assets.load(RenderLayerDescription, DefaultResourcesIDs.opaqueRenderLayerID);

entities.add(new Entity("camera")
  .addComponent(new Transform3D({ position: new Vector3(0, 1.2, 7), localRotation: new Vector3(-0.12, 0, 0) }))
  .addComponent(new Camera3D({ backgroundColor: new Color(12, 12, 16), fieldOfView: 0.8 }))
  .addComponent(new FreeCamera3D()));

entities.add(new Entity("sun")
  .addComponent(new Transform3D({ localRotation: new Vector3(-0.7, 0.4, 0) }))
  .addComponent(new DirectionalLight({ intensity: 2, color: new Color(255, 244, 230) })));

entities.add(new Entity("lamp")
  .addComponent(new Transform3D({ position: new Vector3(0, 2.5, 1.5) }))
  .addComponent(new PointLight({ intensity: 8, color: Color.orange, lightRange: 6 })));

const count = 7;
for (let row = 0; row < 2; row++) {
  for (let i = 0; i < count; i++) {
    const t = i / (count - 1);
    const material = new StandardMaterial(effect, {
      lightingEnabled: true,
      iblEnabled: true,
      baseColor: row === 0 ? new Color(220, 60, 60) : new Color(230, 190, 120),
      roughness: row === 0 ? 0.05 + t * 0.95 : 0.3,
      metallic: row === 0 ? 0 : t,
    });
    material.material.layerDescription = opaque;

    entities.add(new Entity(`sphere_${row}_${i}`)
      .addComponent(new Transform3D({ position: new Vector3((i - (count - 1) / 2) * 1.1, row * 1.2, 0) }))
      .addComponent(new MaterialComponent({ material: material.material }))
      .addComponent(new SphereMesh({ diameter: 0.9, tessellation: 32 }))
      .addComponent(new MeshRenderer()));
  }
}
