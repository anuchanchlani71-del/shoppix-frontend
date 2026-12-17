import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { prefersReducedMotion } from '../../utils/adminGsap'

function isWebGLAvailable() {
  try {
    const canvas = document.createElement('canvas')
    return Boolean(
      window.WebGLRenderingContext &&
        (canvas.getContext('webgl') || canvas.getContext('experimental-webgl'))
    )
  } catch {
    return false
  }
}

function ShoppixBagFallback({ variant = 'card' }) {
  return (
    <div className={`adm-3d-fallback adm-3d-fallback--${variant}`} aria-hidden="true">
      <div className="adm-3d-fallback-ring adm-3d-fallback-ring--outer" />
      <div className="adm-3d-fallback-ring adm-3d-fallback-ring--inner" />
      <div className="adm-3d-fallback-bag">
        <svg viewBox="0 0 28 28">
          <path d="M7.5 10.5V8a6.5 6.5 0 0 1 13 0v2.5" />
          <path d="M5 10.5h18l-1.4 13a2 2 0 0 1-2 1.8H8.4a2 2 0 0 1-2-1.8L5 10.5Z" />
          <path d="M11 16.5c.8 1 2 1.5 3 1.5s2.2-.5 3-1.5" />
        </svg>
      </div>
      <span className="adm-3d-fallback-orb adm-3d-fallback-orb--1" />
      <span className="adm-3d-fallback-orb adm-3d-fallback-orb--2" />
    </div>
  )
}

function ShoppixBagScene({ variant = 'dashboard', enabled = true }) {
  const containerRef = useRef(null)
  const [webglFailed, setWebglFailed] = useState(false)
  const canRenderWebGL = enabled && !prefersReducedMotion() && isWebGLAvailable()
  const fallbackMode = !canRenderWebGL || webglFailed

  useEffect(() => {
    if (!canRenderWebGL || webglFailed) {
      return undefined
    }

    const container = containerRef.current
    if (!container) return undefined

    const isMobile = window.innerWidth < 768
    const width = container.clientWidth || 240
    const height = container.clientHeight || 220

    let renderer
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isMobile,
        alpha: true,
        powerPreference: 'high-performance',
      })
    } catch {
      queueMicrotask(() => setWebglFailed(true))
      return undefined
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1.25 : 2))
    renderer.setSize(width, height)
    renderer.outputColorSpace = THREE.SRGBColorSpace
    container.innerHTML = ''
    container.appendChild(renderer.domElement)

    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 100)
    camera.position.set(0, 0.35, 6.2)

    // Lighting matching SHOPPIX white & royal blue palette
    const ambientLight = new THREE.AmbientLight(0xffffff, 1.35)
    scene.add(ambientLight)

    const keyLight = new THREE.DirectionalLight(0xffffff, 1.75)
    keyLight.position.set(4, 6, 5)
    scene.add(keyLight)

    const blueFillLight = new THREE.PointLight(0x60a5fa, 2.2, 16)
    blueFillLight.position.set(-4, -2, 4)
    scene.add(blueFillLight)

    const indigoRimLight = new THREE.PointLight(0x4f46e5, 1.6, 14)
    indigoRimLight.position.set(3, -3, -3)
    scene.add(indigoRimLight)

    const rootGroup = new THREE.Group()
    scene.add(rootGroup)

    // Disposable tracker
    const geometries = []
    const materials = []
    const trackGeo = (g) => {
      geometries.push(g)
      return g
    }
    const trackMat = (m) => {
      materials.push(m)
      return m
    }

    // Shopping Bag Group
    const bagGroup = new THREE.Group()
    rootGroup.add(bagGroup)

    // Bag Body (trapezoid-like extruded rounded shape)
    const bagShape = new THREE.Shape()
    const wTop = 0.92
    const wBot = 1.06
    const hBag = 1.18
    bagShape.moveTo(-wBot, -hBag / 2)
    bagShape.lineTo(wBot, -hBag / 2)
    bagShape.lineTo(wTop, hBag / 2)
    bagShape.lineTo(-wTop, hBag / 2)
    bagShape.closePath()

    const bodyGeo = trackGeo(
      new THREE.ExtrudeGeometry(bagShape, {
        depth: 0.62,
        bevelEnabled: true,
        bevelSegments: 4,
        steps: 1,
        bevelSize: 0.08,
        bevelThickness: 0.08,
      })
    )
    bodyGeo.center()

    const bodyMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: variant === 'login' ? 0x3b82f6 : 0x2563eb,
        roughness: 0.24,
        metalness: 0.12,
        clearcoat: 0.75,
        clearcoatRoughness: 0.18,
      })
    )
    const bagMesh = new THREE.Mesh(bodyGeo, bodyMat)
    bagGroup.add(bagMesh)

    // Top Navy Cuff Accent
    const cuffGeo = trackGeo(new THREE.BoxGeometry(1.94, 0.18, 0.8))
    const cuffMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x172554,
        roughness: 0.35,
        metalness: 0.25,
      })
    )
    const cuffMesh = new THREE.Mesh(cuffGeo, cuffMat)
    cuffMesh.position.y = 0.56
    bagGroup.add(cuffMesh)

    // Bag Handles (Front & Back)
    const handleGeo = trackGeo(new THREE.TorusGeometry(0.36, 0.055, 16, 42, Math.PI))
    const handleMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xeff6ff,
        roughness: 0.2,
        metalness: 0.4,
      })
    )
    const handleFront = new THREE.Mesh(handleGeo, handleMat)
    handleFront.position.set(0, 0.66, 0.22)
    bagGroup.add(handleFront)

    const handleBack = new THREE.Mesh(handleGeo, handleMat)
    handleBack.position.set(0, 0.66, -0.22)
    bagGroup.add(handleBack)

    // SHOPPIX Brand Smile / Emblem Arc on Bag Front
    const smileGeo = trackGeo(new THREE.TorusGeometry(0.28, 0.042, 14, 36, Math.PI * 0.78))
    const smileMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        emissive: 0x93c5fd,
        emissiveIntensity: 0.35,
        roughness: 0.2,
      })
    )
    const smileMesh = new THREE.Mesh(smileGeo, smileMat)
    smileMesh.rotation.z = Math.PI * 1.11
    smileMesh.position.set(0, 0.08, 0.41)
    bagGroup.add(smileMesh)

    // Orbital Rings around the bag
    const ringMat1 = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x93c5fd,
        transparent: true,
        opacity: 0.55,
        roughness: 0.25,
        metalness: 0.5,
      })
    )
    const ringGeo1 = trackGeo(new THREE.TorusGeometry(1.65, 0.018, 12, 84))
    const ring1 = new THREE.Mesh(ringGeo1, ringMat1)
    ring1.rotation.set(1.15, 0.32, 0)
    rootGroup.add(ring1)

    const ringMat2 = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x2563eb,
        transparent: true,
        opacity: 0.35,
        roughness: 0.3,
        metalness: 0.4,
      })
    )
    const ringGeo2 = trackGeo(new THREE.TorusGeometry(1.95, 0.014, 12, 84))
    const ring2 = new THREE.Mesh(ringGeo2, ringMat2)
    ring2.rotation.set(-0.9, -0.45, 0.2)
    rootGroup.add(ring2)

    // Floating Blue Spheres (reduced count on mobile)
    const sphereSpecs = isMobile
      ? [
          { r: 0.22, pos: [-1.55, 0.7, 0.4], color: 0x60a5fa, speed: 1.1 },
          { r: 0.17, pos: [1.6, -0.55, 0.3], color: 0x93c5fd, speed: 0.9 },
        ]
      : [
          { r: 0.24, pos: [-1.65, 0.75, 0.45], color: 0x60a5fa, speed: 1.15 },
          { r: 0.17, pos: [1.65, -0.6, 0.35], color: 0x93c5fd, speed: 0.9 },
          { r: 0.13, pos: [1.35, 1.05, -0.5], color: 0x2563eb, speed: 1.35 },
          { r: 0.14, pos: [-1.3, -0.95, -0.35], color: 0xdbeafe, speed: 1.05 },
        ]

    const spheres = sphereSpecs.map((spec, idx) => {
      const sGeo = trackGeo(new THREE.SphereGeometry(spec.r, 24, 24))
      const sMat = trackMat(
        new THREE.MeshPhysicalMaterial({
          color: spec.color,
          roughness: 0.18,
          metalness: 0.1,
          clearcoat: 0.85,
        })
      )
      const mesh = new THREE.Mesh(sGeo, sMat)
      mesh.position.set(...spec.pos)
      rootGroup.add(mesh)
      return { mesh, basePos: [...spec.pos], speed: spec.speed, phase: idx * 1.4 }
    })

    // Pointer parallax
    const targetRot = { x: 0.1, y: -0.25 }
    const onPointerMove = (event) => {
      if (isMobile) return
      const rect = container.getBoundingClientRect()
      if (!rect.width || !rect.height) return
      const nx = (event.clientX - rect.left) / rect.width - 0.5
      const ny = (event.clientY - rect.top) / rect.height - 0.5
      targetRot.y = -0.25 + nx * 0.55
      targetRot.x = 0.1 + ny * 0.32
    }

    const onPointerLeave = () => {
      targetRot.x = 0.1
      targetRot.y = -0.25
    }

    container.addEventListener('pointermove', onPointerMove)
    container.addEventListener('pointerleave', onPointerLeave)

    const onResize = () => {
      if (!container) return
      const nextW = container.clientWidth || 240
      const nextH = container.clientHeight || 220
      camera.aspect = nextW / nextH
      camera.updateProjectionMatrix()
      renderer.setSize(nextW, nextH)
    }

    const resizeObserver = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(onResize) : null
    if (resizeObserver) resizeObserver.observe(container)

    let animId = 0
    const clock = new THREE.Clock()

    const animate = () => {
      animId = requestAnimationFrame(animate)
      const t = clock.getElapsedTime()

      bagGroup.position.y = Math.sin(t * 1.4) * 0.1
      bagGroup.rotation.y += (targetRot.y + Math.sin(t * 0.55) * 0.22 - bagGroup.rotation.y) * 0.06
      bagGroup.rotation.x += (targetRot.x - bagGroup.rotation.x) * 0.06

      ring1.rotation.z = t * 0.22
      ring2.rotation.z = -t * 0.18

      spheres.forEach((s) => {
        s.mesh.position.y = s.basePos[1] + Math.sin(t * s.speed + s.phase) * 0.16
        s.mesh.position.x = s.basePos[0] + Math.cos(t * (s.speed * 0.7) + s.phase) * 0.08
      })

      renderer.render(scene, camera)
    }

    animate()

    return () => {
      cancelAnimationFrame(animId)
      container.removeEventListener('pointermove', onPointerMove)
      container.removeEventListener('pointerleave', onPointerLeave)
      if (resizeObserver) resizeObserver.disconnect()

      geometries.forEach((g) => g.dispose())
      materials.forEach((m) => m.dispose())
      renderer.dispose()
      if (renderer.domElement && renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement)
      }
    }
  }, [canRenderWebGL, webglFailed, variant])

  if (fallbackMode) {
    return <ShoppixBagFallback variant={variant} />
  }

  return (
    <div
      ref={containerRef}
      className={`adm-3d-canvas-wrap adm-3d-canvas-wrap--${variant}`}
      aria-hidden="true"
    />
  )
}

export default ShoppixBagScene
