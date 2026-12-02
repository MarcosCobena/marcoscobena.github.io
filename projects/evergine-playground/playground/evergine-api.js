// Copyright © Plain Concepts S.L.U. All rights reserved. Use is subject to license terms.
//
// The JavaScript face of Evergine. Every engine object a script touches is a Proxy over a handle held by the
// C# side (ScriptHost); reading a property, writing one or calling a method becomes one synchronous call into
// .NET. Nothing here knows about any particular component: the members of a type are asked for once
// (Describe) and the proxy is built from that, so the whole public C# API is there, in camelCase.
//
// Structs are the exception. Vector2/3/4, Quaternion and Color live here as plain JavaScript classes with value
// semantics, the same as in C#: reading transform.position gives a copy, and changing that copy changes
// nothing until it is assigned back.

(function () {
  "use strict";

  const ASSEMBLY = "Evergine.Playground.Web";
  const HANDLE = Symbol("evergine.handle");
  const TYPE_NAME = Symbol("evergine.typeName");

  class EvergineError extends Error {
    constructor(message) {
      super(message);
      this.name = "EvergineError";
    }
  }

  function invoke(operation, ...args) {
    const answer = JSON.parse(DotNet.invokeMethod(ASSEMBLY, "Playground:" + operation, ...args));
    if (!answer.ok) {
      throw new EvergineError(answer.error);
    }
    return answer.value;
  }

  // ---------------------------------------------------------------------------------------------------------
  // Value types
  // ---------------------------------------------------------------------------------------------------------

  class ValueType {}

  class Vector2 extends ValueType {
    constructor(x = 0, y = 0) {
      super();
      this.x = x;
      this.y = y;
    }
    static get zero() { return new Vector2(0, 0); }
    static get one() { return new Vector2(1, 1); }
    add(v) { return new Vector2(this.x + v.x, this.y + v.y); }
    subtract(v) { return new Vector2(this.x - v.x, this.y - v.y); }
    scale(s) { return new Vector2(this.x * s, this.y * s); }
    length() { return Math.hypot(this.x, this.y); }
    clone() { return new Vector2(this.x, this.y); }
    toString() { return `(${this.x}, ${this.y})`; }
    toFields() { return { x: this.x, y: this.y }; }
    static fromFields(f) { return new Vector2(f.x, f.y); }
  }
  Vector2.csType = "Evergine.Mathematics.Vector2";

  class Vector3 extends ValueType {
    constructor(x = 0, y = 0, z = 0) {
      super();
      this.x = x;
      this.y = y;
      this.z = z;
    }
    static get zero() { return new Vector3(0, 0, 0); }
    static get one() { return new Vector3(1, 1, 1); }
    static get up() { return new Vector3(0, 1, 0); }
    static get down() { return new Vector3(0, -1, 0); }
    static get right() { return new Vector3(1, 0, 0); }
    static get left() { return new Vector3(-1, 0, 0); }
    static get forward() { return new Vector3(0, 0, -1); }
    static get backward() { return new Vector3(0, 0, 1); }
    static unitX() { return new Vector3(1, 0, 0); }
    static unitY() { return new Vector3(0, 1, 0); }
    static unitZ() { return new Vector3(0, 0, 1); }
    static lerp(a, b, t) { return a.add(b.subtract(a).scale(t)); }
    static dot(a, b) { return a.x * b.x + a.y * b.y + a.z * b.z; }
    static cross(a, b) { return new Vector3(a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x); }
    static distance(a, b) { return a.subtract(b).length(); }
    add(v) { return new Vector3(this.x + v.x, this.y + v.y, this.z + v.z); }
    subtract(v) { return new Vector3(this.x - v.x, this.y - v.y, this.z - v.z); }
    scale(s) { return new Vector3(this.x * s, this.y * s, this.z * s); }
    multiply(v) { return new Vector3(this.x * v.x, this.y * v.y, this.z * v.z); }
    length() { return Math.hypot(this.x, this.y, this.z); }
    normalize() { const l = this.length() || 1; return this.scale(1 / l); }
    clone() { return new Vector3(this.x, this.y, this.z); }
    toString() { return `(${this.x}, ${this.y}, ${this.z})`; }
    toFields() { return { x: this.x, y: this.y, z: this.z }; }
    static fromFields(f) { return new Vector3(f.x, f.y, f.z); }
  }
  Vector3.csType = "Evergine.Mathematics.Vector3";

  class Vector4 extends ValueType {
    constructor(x = 0, y = 0, z = 0, w = 0) {
      super();
      this.x = x;
      this.y = y;
      this.z = z;
      this.w = w;
    }
    clone() { return new Vector4(this.x, this.y, this.z, this.w); }
    toString() { return `(${this.x}, ${this.y}, ${this.z}, ${this.w})`; }
    toFields() { return { x: this.x, y: this.y, z: this.z, w: this.w }; }
    static fromFields(f) { return new Vector4(f.x, f.y, f.z, f.w); }
  }
  Vector4.csType = "Evergine.Mathematics.Vector4";

  class Quaternion extends ValueType {
    constructor(x = 0, y = 0, z = 0, w = 1) {
      super();
      this.x = x;
      this.y = y;
      this.z = z;
      this.w = w;
    }
    static get identity() { return new Quaternion(0, 0, 0, 1); }
    static createFromYawPitchRoll(yaw, pitch, roll) {
      const sr = Math.sin(roll * 0.5), cr = Math.cos(roll * 0.5);
      const sp = Math.sin(pitch * 0.5), cp = Math.cos(pitch * 0.5);
      const sy = Math.sin(yaw * 0.5), cy = Math.cos(yaw * 0.5);
      return new Quaternion(
        cy * sp * cr + sy * cp * sr,
        sy * cp * cr - cy * sp * sr,
        cy * cp * sr - sy * sp * cr,
        cy * cp * cr + sy * sp * sr);
    }
    static createFromAxisAngle(axis, angle) {
      const n = axis.normalize();
      const s = Math.sin(angle * 0.5);
      return new Quaternion(n.x * s, n.y * s, n.z * s, Math.cos(angle * 0.5));
    }
    multiply(q) {
      return new Quaternion(
        this.w * q.x + this.x * q.w + this.y * q.z - this.z * q.y,
        this.w * q.y - this.x * q.z + this.y * q.w + this.z * q.x,
        this.w * q.z + this.x * q.y - this.y * q.x + this.z * q.w,
        this.w * q.w - this.x * q.x - this.y * q.y - this.z * q.z);
    }
    clone() { return new Quaternion(this.x, this.y, this.z, this.w); }
    toString() { return `(${this.x}, ${this.y}, ${this.z}, ${this.w})`; }
    toFields() { return { x: this.x, y: this.y, z: this.z, w: this.w }; }
    static fromFields(f) { return new Quaternion(f.x, f.y, f.z, f.w); }
  }
  Quaternion.csType = "Evergine.Mathematics.Quaternion";

  class Color extends ValueType {
    constructor(r = 0, g = 0, b = 0, a = 255) {
      super();
      this.r = r;
      this.g = g;
      this.b = b;
      this.a = a;
    }
    static fromHex(hex) {
      const h = hex.replace("#", "");
      const n = (i) => parseInt(h.substr(i, 2), 16);
      return new Color(n(0), n(2), n(4), h.length >= 8 ? n(6) : 255);
    }
    static lerp(a, b, t) {
      const mix = (u, v) => Math.round(u + (v - u) * t);
      return new Color(mix(a.r, b.r), mix(a.g, b.g), mix(a.b, b.b), mix(a.a, b.a));
    }
    clone() { return new Color(this.r, this.g, this.b, this.a); }
    toString() { return `Color(${this.r}, ${this.g}, ${this.b}, ${this.a})`; }
    toFields() {
      const byte = (v) => Math.max(0, Math.min(255, Math.round(v)));
      return { r: byte(this.r), g: byte(this.g), b: byte(this.b), a: byte(this.a) };
    }
    static fromFields(f) { return new Color(f.r, f.g, f.b, f.a); }
  }
  Color.csType = "Evergine.Common.Graphics.Color";
  const namedColors = {
    white: [255, 255, 255], black: [0, 0, 0], red: [255, 0, 0], green: [0, 128, 0], lime: [0, 255, 0],
    blue: [0, 0, 255], yellow: [255, 255, 0], cyan: [0, 255, 255], magenta: [255, 0, 255], gray: [128, 128, 128],
    orange: [255, 165, 0], purple: [128, 0, 128], cornflowerBlue: [100, 149, 237], transparent: [0, 0, 0, 0],
  };
  for (const [name, rgba] of Object.entries(namedColors)) {
    Object.defineProperty(Color, name, { get: () => new Color(...rgba), enumerable: true });
  }

  const valueTypes = new Map([Vector2, Vector3, Vector4, Quaternion, Color].map((c) => [c.csType, c]));

  // ---------------------------------------------------------------------------------------------------------
  // Marshalling
  // ---------------------------------------------------------------------------------------------------------

  const proxies = new Map();
  const behaviors = new Map();

  function isPlainObject(value) {
    return value !== null
      && typeof value === "object"
      && value[HANDLE] === undefined
      && !(value instanceof ValueType)
      && !Array.isArray(value)
      && (Object.getPrototypeOf(value) === Object.prototype || Object.getPrototypeOf(value) === null);
  }

  function toWire(value) {
    if (value === undefined || value === null) {
      return null;
    }
    if (typeof value === "function" && value[TYPE_NAME]) {
      return { $type: value[TYPE_NAME] };
    }
    if (typeof value === "object") {
      if (value[HANDLE] !== undefined) {
        return { $h: value[HANDLE] };
      }
      if (value instanceof ValueType) {
        return { $s: value.constructor.csType, v: value.toFields() };
      }
      if (Array.isArray(value)) {
        return value.map(toWire);
      }
      const out = {};
      for (const [key, item] of Object.entries(value)) {
        out[key] = toWire(item);
      }
      return value.$s ? { $s: value.$s, v: out } : out;
    }
    return value;
  }

  function fromWire(wire) {
    if (wire === null || typeof wire !== "object") {
      return wire;
    }
    if (Array.isArray(wire)) {
      return wire.map(fromWire);
    }
    if ("$h" in wire) {
      if ("$sid" in wire && behaviors.has(wire.$sid)) {
        return behaviors.get(wire.$sid);
      }
      return proxyFor(wire.$h, wire.$t);
    }
    if ("$s" in wire) {
      const fields = {};
      for (const [key, item] of Object.entries(wire.v)) {
        fields[key] = fromWire(item);
      }
      const known = valueTypes.get(wire.$s);
      if (known) {
        return known.fromFields(fields);
      }
      Object.defineProperty(fields, "$s", { value: wire.$s, enumerable: false });
      return fields;
    }
    if ("$type" in wire) {
      return type(wire.$type);
    }
    return wire;
  }

  // ---------------------------------------------------------------------------------------------------------
  // Types and instances
  // ---------------------------------------------------------------------------------------------------------

  const descriptions = new Map();

  function describe(typeName) {
    let description = descriptions.get(typeName);
    if (!description) {
      description = invoke("Describe", typeName);
      description.lookup = indexMembers(description.members);
      description.staticLookup = indexMembers(description.statics);
      descriptions.set(typeName, description);
      descriptions.set(description.name, description);
    }
    return description;
  }

  // C# developers will write AddComponent as often as addComponent, so either is accepted.
  function indexMembers(members) {
    const lookup = new Map();
    for (const [name, kind] of Object.entries(members)) {
      lookup.set(name.toLowerCase(), { name, kind });
    }
    return lookup;
  }

  function findMember(lookup, key) {
    return typeof key === "string" ? lookup.get(key.toLowerCase()) : undefined;
  }

  function proxyFor(handle, typeName) {
    const existing = proxies.get(handle);
    if (existing) {
      return existing;
    }
    const description = describe(typeName);
    const target = { [HANDLE]: handle, [TYPE_NAME]: typeName };
    const proxy = new Proxy(target, {
      get(t, key) {
        if (typeof key === "symbol") {
          return t[key];
        }
        if (key === "then") {
          return undefined;
        }
        if (key === "toJSON") {
          return () => ({ $h: handle, $t: typeName });
        }
        const member = findMember(description.lookup, key);
        if (!member) {
          return undefined;
        }
        if (member.kind === "m") {
          return (...args) => fromWire(invoke("Call", handle, member.name, JSON.stringify(args.map(toWire))));
        }
        return fromWire(invoke("Get", handle, member.name));
      },
      set(t, key, value) {
        if (typeof key === "symbol") {
          t[key] = value;
          return true;
        }
        const member = findMember(description.lookup, key);
        if (!member || member.kind !== "p") {
          throw new EvergineError(`${description.shortName} has no property called '${key}'.`);
        }
        invoke("Set", handle, member.name, JSON.stringify(toWire(value)));
        return true;
      },
      has(t, key) {
        return findMember(description.lookup, key) !== undefined;
      },
    });
    proxies.set(handle, proxy);
    return proxy;
  }

  const types = new Map();

  // A constructor function for an engine type. `new T(args..., { init })` stands for C#'s
  // `new T(args...) { Init = ... }`: a trailing plain object is the initializer, never an argument.
  function type(typeName) {
    const cached = types.get(typeName);
    if (cached) {
      return cached;
    }
    const description = describe(typeName);
    if (types.has(description.name)) {
      return types.get(description.name);
    }
    const EngineType = function () {};
    Object.defineProperty(EngineType, "name", { value: description.shortName });
    const proxy = new Proxy(EngineType, {
      construct(f, args) {
        const init = args.length > 0 && isPlainObject(args[args.length - 1]) ? args.pop() : null;
        return fromWire(invoke(
          "Create",
          description.name,
          JSON.stringify(args.map(toWire)),
          init ? JSON.stringify(toWire(init)) : null));
      },
      apply() {
        throw new EvergineError(`Use 'new ${description.shortName}(...)' to create one.`);
      },
      get(f, key) {
        if (key === TYPE_NAME) {
          return description.name;
        }
        if (key === Symbol.hasInstance) {
          return (value) => value !== null && typeof value === "object" && value[TYPE_NAME] === description.name;
        }
        const member = findMember(description.staticLookup, key);
        if (!member) {
          return f[key];
        }
        if (member.kind === "m") {
          return (...args) => fromWire(invoke("CallStatic", description.name, member.name, JSON.stringify(args.map(toWire))));
        }
        return fromWire(invoke("GetStatic", description.name, member.name));
      },
      set(f, key, value) {
        const member = findMember(description.staticLookup, key);
        if (!member || member.kind !== "p") {
          throw new EvergineError(`${description.shortName} has no static property called '${key}'.`);
        }
        invoke("SetStatic", description.name, member.name, JSON.stringify(toWire(value)));
        return true;
      },
    });
    types.set(typeName, proxy);
    types.set(description.name, proxy);
    return proxy;
  }

  // ---------------------------------------------------------------------------------------------------------
  // Behaviors written in JavaScript
  // ---------------------------------------------------------------------------------------------------------

  let nextBehaviorId = 1;

  // Base class for per-frame logic, like C#'s Behavior. Override any of onAttached, onActivated, start,
  // update(seconds), onDeactivated and onDetached. `this.owner` is the entity it was added to.
  class Behavior {
    constructor() {
      const id = nextBehaviorId++;
      const wire = invoke("CreateBehavior", id);
      Object.defineProperty(this, HANDLE, { value: wire.$h });
      Object.defineProperty(this, "scriptId", { value: id });
      behaviors.set(id, this);
    }

    get engine() {
      return proxyFor(this[HANDLE], "Evergine.Playground.ScriptBehavior");
    }

    get owner() {
      return this.engine.owner;
    }

    get isEnabled() {
      return this.engine.isEnabled;
    }

    set isEnabled(value) {
      this.engine.isEnabled = value;
    }
  }

  const behaviorMethods = {
    attached: "onAttached",
    activated: "onActivated",
    start: "start",
    update: "update",
    deactivated: "onDeactivated",
    detached: "onDetached",
  };

  // ---------------------------------------------------------------------------------------------------------
  // Running scripts
  // ---------------------------------------------------------------------------------------------------------

  const commonTypes = [
    "Entity", "Transform3D", "Camera3D", "FreeCamera3D", "DirectionalLight", "PointLight", "SpotLight",
    "MaterialComponent", "MeshRenderer", "CubeMesh", "SphereMesh", "PlaneMesh", "CylinderMesh", "ConeMesh",
    "CapsuleMesh", "TorusMesh", "TeapotMesh", "PyramidMesh", "Spinner", "StandardMaterial", "Material",
    "Effect", "RenderLayerDescription", "DefaultResourcesIDs", "MathHelper",
  ];

  const state = {
    globals: null,
    pendingCode: null,
    listeners: { error: [], log: [], ran: [] },
  };

  function emit(kind, payload) {
    for (const listener of state.listeners[kind]) {
      listener(payload);
    }
  }

  function buildGlobals() {
    const globals = { Vector2, Vector3, Vector4, Quaternion, Color, Behavior, Evergine: api };
    for (const name of commonTypes) {
      try {
        globals[name] = type(name);
      } catch (error) {
        console.warn(`Evergine playground: '${name}' is not available: ${error.message}`);
      }
    }
    return globals;
  }

  function reportError(error, where) {
    emit("error", { error, where });
  }

  const api = {
    EvergineError,
    type,
    Behavior,
    Vector2, Vector3, Vector4, Quaternion, Color,

    // Runs a script against a fresh scene. The scene is rebuilt on the engine's next frame, and the script
    // runs then, as CreateScene would in C#.
    run(code) {
      state.pendingCode = code;
      behaviors.clear();
      proxies.clear();
      try {
        invoke("Reset");
      } catch (error) {
        reportError(error, "reset");
      }
    },

    on(kind, listener) {
      state.listeners[kind].push(listener);
    },

    get globalNames() {
      return Object.keys(state.globals || {});
    },
  };

  window.Evergine = api;

  // Called by the C# side; see Program.WebCallbacks.
  window._evergine_playground = {
    ready() {
      state.globals = buildGlobals();
      emit("ran", { ready: true });
    },

    sceneCreated(sceneJson) {
      const scene = fromWire(JSON.parse(sceneJson));
      const code = state.pendingCode;
      if (code === null) {
        return;
      }
      const names = Object.keys(state.globals).concat("scene");
      const values = Object.values(state.globals).concat(scene);
      const started = performance.now();
      try {
        new Function(...names, `"use strict";\n${code}`)(...values);
      } catch (error) {
        reportError(error, "script");
        return;
      }
      emit("ran", { milliseconds: performance.now() - started });
    },

    behaviorEvent(scriptId, eventName, seconds) {
      const behavior = behaviors.get(scriptId);
      const method = behavior && !behavior.failed && behavior[behaviorMethods[eventName]];
      if (typeof method !== "function") {
        return;
      }
      try {
        method.call(behavior, seconds);
      } catch (error) {
        Object.defineProperty(behavior, "failed", { value: true });
        reportError(error, `${behavior.constructor.name}.${behaviorMethods[eventName]}`);
      }
    },

    frameFailed(message) {
      reportError(new EvergineError(message), "frame");
    },
  };
})();
