import * as T from "three";

export function wheelInput(canvas, scene, cam, handle) {
  const ray = new T.Raycaster(),
    tip = document.querySelector("#wheelTip");
  let pointer = null,
    prev,
    dragging = false;
  function onWheel(e) {
    if (canvas.closest(".exploding")) return false;
    const b = canvas.getBoundingClientRect();
    ray.setFromCamera(
      {
        x: (2 * (e.clientX - b.left)) / b.width - 1,
        y: 1 - (2 * (e.clientY - b.top)) / b.height,
      },
      cam,
    );
    for (const hit of ray.intersectObjects(scene.children)) {
      let node = hit.object,
        id;
      while (node && node.visible) {
        id = node.userData.id || id;
        node = node.parent;
      }
      if (!node && id) return id === "车轮";
    }
    return false;
  }
  function clear() {
    tip.hidden = true;
    canvas.style.cursor = "";
  }
  canvas.addEventListener(
    "pointerdown",
    (e) => {
      clear();
      if (e.button !== 0 || !e.isPrimary || !onWheel(e)) return;
      pointer = e.pointerId;
      prev = e;
      dragging = false;
      e.stopImmediatePropagation();
      canvas.setPointerCapture(pointer);
    },
    true,
  );
  canvas.addEventListener(
    "pointermove",
    (e) => {
      if (pointer === null) {
        if (e.buttons || e.pointerType !== "mouse" || !onWheel(e))
          return clear();
        canvas.style.cursor = "ns-resize";
        const rect = canvas.getBoundingClientRect();
        tip.hidden = false;
        tip.style.left =
          Math.max(
            8,
            Math.min(
              rect.width - tip.offsetWidth - 8,
              e.clientX - rect.left - 80,
            ),
          ) + "px";
        tip.style.top = Math.max(8, e.clientY - rect.top - 53) + "px";
        return;
      }
      if (pointer !== e.pointerId) return;
      e.stopImmediatePropagation();
      const dx = e.clientX - prev.clientX,
        dy = e.clientY - prev.clientY;
      if (!dragging && Math.hypot(dx, dy) < 4) return;
      dragging = true;
      canvas.style.cursor = "grabbing";
      handle(((Math.abs(dy) > Math.abs(dx) ? -dy : dx) * Math.PI) / 180);
      prev = e;
    },
    true,
  );
  function stop(e) {
    if (pointer !== e.pointerId) return;
    pointer = null;
    clear();
    if (dragging || e.type !== "pointerup") e.stopImmediatePropagation();
  }
  for (const event of ["pointerup", "pointercancel", "lostpointercapture"])
    canvas.addEventListener(event, stop, true);
  canvas.addEventListener("pointerleave", clear);
}

// Each arc lies in the actual rotation plane. Its tip follows the tangent.
export function directionRing(scene, x, z, radius) {
  const root = new T.Group();
  scene.add(root);
  root.position.set(x, 0, z);
  const white = new T.MeshBasicMaterial({ color: 0xffffff }),
    edge = new T.MeshBasicMaterial({ color: 0x233244, side: T.BackSide });
  const marker = new T.Group(),
    arc = new T.Group();
  root.add(marker, arc);
  function add(parent, geometry, material) {
    const o = new T.Mesh(geometry, material);
    material.depthTest = false;
    material.depthWrite = false;
    o.renderOrder = material === white ? 8 : 7;
    parent.add(o);
    o.raycast = () => {};
    return o;
  }
  for (const [material, extra] of [
    [white, 0],
    [edge, 1.8],
  ]) {
    let g = new T.TorusGeometry(radius, 3.2 + extra, 10, 72, Math.PI * 1.5);
    g.rotateY(Math.PI / 2);
    g.rotateX(Math.PI / 2);
    add(arc, g, material);
    const head = add(
      arc,
      new T.ConeGeometry(10 + extra, 22 + extra * 2, 16),
      material,
    );
    head.position.set(0, 8, -radius);
    const mark = add(
      marker,
      new T.BoxGeometry(10 + extra, 16 + extra, 6 + extra),
      material,
    );
    mark.position.y = radius - 8;
  }
  return (visible, angle, sign) => {
    root.visible = !!visible;
    arc.visible = !!sign;
    arc.scale.z = sign || 1;
    marker.rotation.x = angle;
    marker.visible = !!sign;
  };
}
