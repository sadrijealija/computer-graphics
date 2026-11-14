import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/Addons.js'
import GUI from 'three/examples/jsm/libs/lil-gui.module.min.js'

// scene and camera
const scene = new THREE.Scene()

const camera = new THREE.PerspectiveCamera(60, innerWidth / innerHeight, 0.1, 100)
camera.position.set(0, 5, 9)

const renderer = new THREE.WebGLRenderer({ antialias: true })
renderer.setSize(innerWidth, innerHeight)
document.body.appendChild(renderer.domElement)

const control = new OrbitControls(camera, renderer.domElement)

// lights
scene.add(new THREE.AmbientLight(0xffffff, 0.5))

const dir = new THREE.DirectionalLight(0xffffff, 2.5)
dir.position.set(4, 6, 5)
scene.add(dir)

// floor grid
scene.add(new THREE.GridHelper(20, 20))

const pickables = []
const colors = [0xFF5733, 0x2ECC71, 0x3498DB, 0x9B59B6]

// TODO 1 - using different shapes instead of just boxes and spheres
const geometries = [
    new THREE.BoxGeometry(1, 1, 1),
    new THREE.ConeGeometry(0.6, 1.2, 32),
    new THREE.CylinderGeometry(0.5, 0.5, 1.2, 32),
    new THREE.TorusGeometry(0.5, 0.2, 16, 50)
]

const heights = [0.5, 0.6, 0.6, 0.7]

for (let i = 0; i < 4; i++) {

    const material = new THREE.MeshStandardMaterial({
        color: colors[i]
    })

    const mesh = new THREE.Mesh(geometries[i], material)

    mesh.position.set(-4 + i * 3, heights[i], 0)

    scene.add(mesh)
    pickables.push(mesh)
}

// pointer position
const pointer = new THREE.Vector2()

function updatePointer(event) {
    const rect = renderer.domElement.getBoundingClientRect()

    const px = event.clientX - rect.left
    const py = event.clientY - rect.top
    const W = rect.width
    const H = rect.height

    pointer.x = (2 * px) / W - 1
    pointer.y = 1 - (2 * py) / H
}

// raycaster for selecting objects
const rayCaster = new THREE.Raycaster()
let selected = null
let dragging = false

renderer.domElement.addEventListener('pointerdown', (event) => {

    updatePointer(event)
    rayCaster.setFromCamera(pointer, camera)

    const hits = rayCaster.intersectObjects(pickables)

    // remove previous highlight
    if (selected) {
        selected.material.emissive.setHex(0x000000)
    }

    selected = hits.length > 0 ? hits[0].object : null

    if (selected) {
        selected.material.emissive.setHex(0x882200)
        dragging = true
        control.enabled = false
    }
})

// plane for dragging objects
const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0)
const intersect = new THREE.Vector3()

renderer.domElement.addEventListener('pointermove', (event) => {

    if (!dragging) {
        return
    }

    updatePointer(event)
    rayCaster.setFromCamera(pointer, camera)

    if (rayCaster.ray.intersectPlane(plane, intersect)) {

        // TODO 3 - keep the objects inside the grid
        selected.position.x = THREE.MathUtils.clamp(intersect.x, -9, 9)
        selected.position.z = THREE.MathUtils.clamp(intersect.z, -9, 9)
    }
})

// stop dragging when mouse is released
window.addEventListener('pointerup', () => {
    dragging = false
    control.enabled = true
})

window.addEventListener('pointercancel', () => {
    dragging = false
    control.enabled = true
})

// TODO 2 - save both position and scale for the reset button
const initialPositions = pickables.map(obj => obj.position.clone())
const initialScales = pickables.map(obj => obj.scale.clone())

const gui = new GUI()

gui.add({
    reset() {

        for (let i = 0; i < pickables.length; i++) {
            pickables[i].position.copy(initialPositions[i])
            pickables[i].scale.copy(initialScales[i])
            pickables[i].material.emissive.setHex(0x000000)
        }

        selected = null
        dragging = false
        control.enabled = true
    }
}, 'reset').name('Reset Positions & Scale')

// resize the scene with the window
window.addEventListener('resize', () => {
    camera.aspect = innerWidth / innerHeight
    camera.updateProjectionMatrix()
    renderer.setSize(innerWidth, innerHeight)
})

// animation
function animate() {
    requestAnimationFrame(animate)
    control.update()
    renderer.render(scene, camera)
}

animate()
