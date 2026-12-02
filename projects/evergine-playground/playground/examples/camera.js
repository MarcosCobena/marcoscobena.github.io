// Moving the camera from a script.
// The camera is an entity like any other: move its Transform3D. Here a behavior orbits it around the scene
// and keeps it looking at the centre.

const assets = scene.managers.assetSceneManager;
const entities = scene.managers.entityManager;
const effect = assets.load(Effect, DefaultResourcesIDs.standardEffectID);
const opaque = assets.load(RenderLayerDescription, DefaultResourcesIDs.opaqueRenderLayerID);

function makeMaterial(color) {
  const material = new StandardMaterial(effect, { lightingEnabled: true, iblEnabled: true, baseColor: color, roughness: 0.6 });
  material.material.layerDescription = opaque;
  return material.material;
}

class Orbit extends Behavior {
  radius = 6;
  height = 2.5;
  speed = 0.4;
  target = Vector3.zero;
  angle = 0;

  start() {
    this.transform = this.owner.findComponent(Transform3D);
  }

  update(seconds) {
    this.angle += seconds * this.speed;
    const position = new Vector3(Math.sin(this.angle) * this.radius, this.height, Math.cos(this.angle) * this.radius);
    const forward = this.target.subtract(position).normalize();

    this.transform.position = position;
    this.transform.localRotation = new Vector3(Math.asin(forward.y), Math.atan2(-forward.x, -forward.z), 0);
  }
}

const camera = new Camera3D({ backgroundColor: new Color(30, 34, 44) });
entities.add(new Entity("camera")
  .addComponent(new Transform3D())
  .addComponent(camera)
  .addComponent(new Orbit()));

entities.add(new Entity("sun")
  .addComponent(new Transform3D({ localRotation: new Vector3(-0.9, 0.6, 0) }))
  .addComponent(new DirectionalLight({ intensity: 3, isShadowEnabled: true })));

entities.add(new Entity("floor")
  .addComponent(new Transform3D({ position: new Vector3(0, -0.5, 0) }))
  .addComponent(new MaterialComponent({ material: makeMaterial(new Color(70, 74, 82)) }))
  .addComponent(new PlaneMesh({ width: 12, height: 12 }))
  .addComponent(new MeshRenderer()));

entities.add(new Entity("teapot")
  .addComponent(new Transform3D({ scale: new Vector3(1.5, 1.5, 1.5) }))
  .addComponent(new MaterialComponent({ material: makeMaterial(Color.orange) }))
  .addComponent(new TeapotMesh())
  .addComponent(new MeshRenderer()));

// Any member of the C# API is there: try camera.fieldOfView = 1.2, or camera.backgroundColor = Color.black.
console.log("Camera field of view:", camera.fieldOfView);
