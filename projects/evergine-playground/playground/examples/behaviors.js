// Behaviors written in JavaScript.
// Extend Behavior and override update(seconds), like a C# Behavior overrides Update(TimeSpan).
// It also has onAttached, onActivated, start, onDeactivated and onDetached, and `this.owner` is its entity.

const assets = scene.managers.assetSceneManager;
const entities = scene.managers.entityManager;
const effect = assets.load(Effect, DefaultResourcesIDs.standardEffectID);
const opaque = assets.load(RenderLayerDescription, DefaultResourcesIDs.opaqueRenderLayerID);

entities.add(new Entity("camera")
  .addComponent(new Transform3D({ position: new Vector3(0, 4, 9), localRotation: new Vector3(-0.42, 0, 0) }))
  .addComponent(new Camera3D({ backgroundColor: new Color(20, 22, 28) }))
  .addComponent(new FreeCamera3D()));

entities.add(new Entity("sun")
  .addComponent(new Transform3D({ localRotation: new Vector3(-0.9, 0.6, 0) }))
  .addComponent(new DirectionalLight({ intensity: 3, isShadowEnabled: true })));

class Wave extends Behavior {
  phase = 0;
  speed = 2;
  height = 0.6;
  elapsed = 0;

  start() {
    // Values are copies, as with C# structs: read, change, assign back.
    this.transform = this.owner.findComponent(Transform3D);
    this.base = this.transform.position;
  }

  update(seconds) {
    this.elapsed += seconds;
    const y = Math.sin(this.elapsed * this.speed + this.phase) * this.height;
    this.transform.position = this.base.add(new Vector3(0, y, 0));
  }
}

function makeMaterial(color) {
  const material = new StandardMaterial(effect, { lightingEnabled: true, iblEnabled: true, baseColor: color, roughness: 0.5 });
  material.material.layerDescription = opaque;
  return material.material;
}

const size = 5;
for (let x = 0; x < size; x++) {
  for (let z = 0; z < size; z++) {
    const color = Color.lerp(Color.orange, Color.cornflowerBlue, (x + z) / (2 * size - 2));
    const wave = new Wave();
    wave.phase = (x + z) * 0.6;

    entities.add(new Entity(`cube_${x}_${z}`)
      .addComponent(new Transform3D({ position: new Vector3(x - (size - 1) / 2, 0, z - (size - 1) / 2), scale: new Vector3(0.8, 0.8, 0.8) }))
      .addComponent(new MaterialComponent({ material: makeMaterial(color) }))
      .addComponent(new CubeMesh())
      .addComponent(new MeshRenderer())
      .addComponent(wave));
  }
}
