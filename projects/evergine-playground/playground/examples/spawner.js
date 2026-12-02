// Adding and removing entities while the scene runs.
// A behavior on an empty entity drops a sphere every half second and removes the oldest one when there
// are too many, with EntityManager.Add and EntityManager.Remove, as in C#.

const assets = scene.managers.assetSceneManager;
const entities = scene.managers.entityManager;
const effect = assets.load(Effect, DefaultResourcesIDs.standardEffectID);
const opaque = assets.load(RenderLayerDescription, DefaultResourcesIDs.opaqueRenderLayerID);

entities.add(new Entity("camera")
  .addComponent(new Transform3D({ position: new Vector3(0, 3, 10), localRotation: new Vector3(-0.25, 0, 0) }))
  .addComponent(new Camera3D({ backgroundColor: new Color(18, 20, 26) }))
  .addComponent(new FreeCamera3D()));

entities.add(new Entity("sun")
  .addComponent(new Transform3D({ localRotation: new Vector3(-0.9, 0.6, 0) }))
  .addComponent(new DirectionalLight({ intensity: 3 })));

const palette = [Color.orange, Color.cornflowerBlue, new Color(120, 200, 120), new Color(230, 90, 120)].map((color) => {
  const material = new StandardMaterial(effect, { lightingEnabled: true, iblEnabled: true, baseColor: color, roughness: 0.35 });
  material.material.layerDescription = opaque;
  return material.material;
});

class Fall extends Behavior {
  velocity = 0;

  start() {
    this.transform = this.owner.findComponent(Transform3D);
  }

  update(seconds) {
    this.velocity -= 9.8 * seconds;
    const position = this.transform.position;
    position.y += this.velocity * seconds;
    if (position.y < 0) {
      position.y = 0;
      this.velocity = -this.velocity * 0.6;
    }
    this.transform.position = position;
  }
}

class Spawner extends Behavior {
  every = 0.5;
  max = 25;
  timer = 0;
  spawned = [];
  count = 0;

  update(seconds) {
    this.timer += seconds;
    if (this.timer < this.every) {
      return;
    }
    this.timer = 0;

    const sphere = new Entity(`sphere_${this.count}`)
      .addComponent(new Transform3D({ position: new Vector3((Math.random() - 0.5) * 6, 6, (Math.random() - 0.5) * 3) }))
      .addComponent(new MaterialComponent({ material: palette[this.count % palette.length] }))
      .addComponent(new SphereMesh({ diameter: 0.6 }))
      .addComponent(new MeshRenderer())
      .addComponent(new Fall());
    entities.add(sphere);
    this.spawned.push(sphere);
    this.count++;

    if (this.spawned.length > this.max) {
      entities.remove(this.spawned.shift());
    }
  }
}

entities.add(new Entity("spawner").addComponent(new Spawner()));
