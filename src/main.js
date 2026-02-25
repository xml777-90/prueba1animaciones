import * as THREE from 'three'

/* ---------- ESCENA ---------- */

const scene = new THREE.Scene()
scene.background = new THREE.Color(0x081018)

const camera = new THREE.PerspectiveCamera(
  65,
  window.innerWidth / window.innerHeight,
  0.1,
  2000
)
camera.position.set(0, 0, 28)

const renderer = new THREE.WebGLRenderer({ antialias: true })
renderer.setSize(window.innerWidth, window.innerHeight)
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
document.body.appendChild(renderer.domElement)

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight
  camera.updateProjectionMatrix()
  renderer.setSize(window.innerWidth, window.innerHeight)
})

/* ---------- LUCES ---------- */

const ambient = new THREE.AmbientLight(0xffffff, 0.4)
scene.add(ambient)

const pointLight = new THREE.PointLight(0x82d300, 1.5)
pointLight.position.set(10, 10, 10)
scene.add(pointLight)

/* ---------- NODOS ---------- */

const nodes = []
const nodeCount = 180
const radius = 12

const nodeGeometry = new THREE.SphereGeometry(0.18, 16, 16)
const nodeMaterial = new THREE.MeshStandardMaterial({
  color: 0x82d300,
  emissive: 0x82d300,
  emissiveIntensity: 0.6
})

for (let i = 0; i < nodeCount; i++) {
  const phi = Math.acos(2 * Math.random() - 1)
  const theta = 2 * Math.PI * Math.random()

  const x = radius * Math.sin(phi) * Math.cos(theta)
  const y = radius * Math.sin(phi) * Math.sin(theta)
  const z = radius * Math.cos(phi)

  const node = new THREE.Mesh(nodeGeometry, nodeMaterial)
  node.position.set(x, y, z)

  scene.add(node)
  nodes.push(node)
}

/* ---------- CONEXIONES ---------- */

const lineMaterial = new THREE.LineBasicMaterial({
  color: 0x003a4a,
  transparent: true,
  opacity: 0.5
})

for (let i = 0; i < nodes.length; i++) {
  for (let j = i + 1; j < nodes.length; j++) {
    const dist = nodes[i].position.distanceTo(nodes[j].position)

    if (dist < 4.5) {
      const points = []
      points.push(nodes[i].position)
      points.push(nodes[j].position)

      const geometryLine = new THREE.BufferGeometry().setFromPoints(points)
      const line = new THREE.Line(geometryLine, lineMaterial)
      scene.add(line)
    }
  }
}

/* ---------- ANIMACIÓN ---------- */

function animate() {
  requestAnimationFrame(animate)

  scene.rotation.y += 0.0012
  scene.rotation.x += 0.0004

  renderer.render(scene, camera)
}

animate()