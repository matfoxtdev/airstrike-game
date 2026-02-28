'use client'

import { useState, useEffect, useRef, useCallback } from 'react'

interface Strike {
  id: number
  time: string
  coords: { x: number; y: number }
  target: string
}

interface Drone {
  id: number
  x: number
  y: number
  targetX: number
  targetY: number
  active: boolean
}

interface Explosion {
  id: number
  x: number
  y: number
}

// Generate random coordinates within the map
const generateRandomCoords = (mapWidth: number, mapHeight: number) => {
  const padding = 50
  return {
    x: padding + Math.random() * (mapWidth - padding * 2),
    y: padding + Math.random() * (mapHeight - padding * 2)
  }
}

// Format time
const formatTime = () => {
  const now = new Date()
  return now.toLocaleTimeString('en-US', { 
    hour12: false, 
    hour: '2-digit', 
    minute: '2-digit', 
    second: '2-digit' 
  })
}

export default function Home() {
  const [droneCount, setDroneCount] = useState(12)
  const [strikes, setStrikes] = useState<Strike[]>([])
  const [drones, setDrones] = useState<Drone[]>([])
  const [explosions, setExplosions] = useState<Explosion[]>([])
  const [showDamageReport, setShowDamageReport] = useState(false)
  const [damageCoords, setDamageCoords] = useState({ x: 0, y: 0 })
  const [coordinates, setCoordinates] = useState({ x: 0, y: 0 })
  const [altitude, setAltitude] = useState(15000)
  const [sweepAngle, setSweepAngle] = useState(0)
  
  const mapRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const strikeIdRef = useRef(0)
  const droneIdRef = useRef(0)
  const explosionIdRef = useRef(0)

  // Draw radar background
  const drawRadar = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const width = canvas.width
    const height = canvas.height

    // Clear canvas
    ctx.fillStyle = '#050505'
    ctx.fillRect(0, 0, width, height)

    // Draw grid
    ctx.strokeStyle = '#003311'
    ctx.lineWidth = 1

    // Vertical lines
    for (let x = 0; x < width; x += 40) {
      ctx.beginPath()
      ctx.moveTo(x, 0)
      ctx.lineTo(x, height)
      ctx.stroke()
    }

    // Horizontal lines
    for (let y = 0; y < height; y += 40) {
      ctx.beginPath()
      ctx.moveTo(0, y)
      ctx.lineTo(width, y)
      ctx.stroke()
    }

    // Draw radar circles
    const centerX = width / 2
    const centerY = height / 2
    const maxRadius = Math.min(width, height) / 2 - 50

    ctx.strokeStyle = '#004d15'
    ctx.lineWidth = 1

    for (let r = 50; r <= maxRadius; r += 80) {
      ctx.beginPath()
      ctx.arc(centerX, centerY, r, 0, Math.PI * 2)
      ctx.stroke()
    }

    // Draw cross lines
    ctx.beginPath()
    ctx.moveTo(centerX, 50)
    ctx.lineTo(centerX, height - 50)
    ctx.stroke()

    ctx.beginPath()
    ctx.moveTo(50, centerY)
    ctx.lineTo(width - 50, centerY)
    ctx.stroke()

    // Draw coordinate markers
    ctx.fillStyle = '#00aa2a'
    ctx.font = '10px Share Tech Mono'
    
    const markers = [
      { x: centerX, y: 50, label: 'N' },
      { x: centerX, y: height - 50, label: 'S' },
      { x: 50, y: centerY, label: 'W' },
      { x: width - 50, y: centerY, label: 'E' }
    ]

    markers.forEach(m => {
      ctx.fillText(m.label, m.x - 5, m.y + 4)
    })

  }, [])

  // Resize canvas
  useEffect(() => {
    const resizeCanvas = () => {
      const canvas = canvasRef.current
      const container = mapRef.current
      if (!canvas || !container) return

      canvas.width = container.clientWidth
      canvas.height = container.clientHeight
      drawRadar()
    }

    resizeCanvas()
    window.addEventListener('resize', resizeCanvas)
    return () => window.removeEventListener('resize', resizeCanvas)
  }, [drawRadar])

  // Radar sweep animation
  useEffect(() => {
    const interval = setInterval(() => {
      setSweepAngle(prev => (prev + 2) % 360)
    }, 50)
    return () => clearInterval(interval)
  }, [])

  // Mouse movement tracking
  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (!mapRef.current) return
      const rect = mapRef.current.getBoundingClientRect()
      setCoordinates({
        x: Math.round(e.clientX - rect.left),
        y: Math.round(e.clientY - rect.top)
      })
    }

    const map = mapRef.current
    if (map) {
      map.addEventListener('mousemove', handleMouseMove)
    }

    return () => {
      if (map) {
        map.removeEventListener('mousemove', handleMouseMove)
      }
    }
  }, [])

  // Altitude animation
  useEffect(() => {
    const interval = setInterval(() => {
      setAltitude(prev => {
        const change = Math.random() * 200 - 100
        return Math.max(10000, Math.min(25000, prev + change))
      })
    }, 1000)
    return () => clearInterval(interval)
  }, [])

  // Auto-demo: trigger strikes
  useEffect(() => {
    const triggerStrike = () => {
      const canvas = canvasRef.current
      if (!canvas) return

      const mapWidth = canvas.width
      const mapHeight = canvas.height

      // Create drone
      const startCoords = generateRandomCoords(mapWidth, mapHeight)
      const targetCoords = generateRandomCoords(mapWidth, mapHeight)
      
      const newDrone: Drone = {
        id: droneIdRef.current++,
        x: startCoords.x,
        y: startCoords.y,
        targetX: targetCoords.x,
        targetY: targetCoords.y,
        active: true
      }

      setDrones(prev => [...prev, newDrone])
      setDroneCount(prev => prev - 1)

      // Animate drone to target
      const duration = 2000
      const startTime = Date.now()

      const animateDrone = () => {
        const elapsed = Date.now() - startTime
        const progress = Math.min(elapsed / duration, 1)

        setDrones(prev => prev.map(d => {
          if (d.id === newDrone.id) {
            return {
              ...d,
              x: startCoords.x + (targetCoords.x - startCoords.x) * progress,
              y: startCoords.y + (targetCoords.y - startCoords.y) * progress
            }
          }
          return d
        }))

        if (progress < 1) {
          requestAnimationFrame(animateDrone)
        } else {
          // Drone reached target - create explosion
          setDrones(prev => prev.filter(d => d.id !== newDrone.id))
          setDroneCount(prev => prev + 1)

          // Create explosion
          const newExplosion: Explosion = {
            id: explosionIdRef.current++,
            x: targetCoords.x,
            y: targetCoords.y
          }
          setExplosions(prev => [...prev, newExplosion])

          // Show damage report
          setDamageCoords({ x: targetCoords.x, y: targetCoords.y })
          setShowDamageReport(true)
          setTimeout(() => setShowDamageReport(false), 2000)

          // Add to strike log
          const newStrike: Strike = {
            id: strikeIdRef.current++,
            time: formatTime(),
            coords: targetCoords,
            target: 'HOSTILE UNIT ELIMINATED'
          }
          setStrikes(prev => [newStrike, ...prev].slice(0, 10))

          // Remove explosion after animation
          setTimeout(() => {
            setExplosions(prev => prev.filter(e => e.id !== newExplosion.id))
          }, 1000)
        }
      }

      requestAnimationFrame(animateDrone)
    }

    // Initial strike
    setTimeout(triggerStrike, 2000)

    // Auto strikes every 5-8 seconds
    const interval = setInterval(() => {
      if (Math.random() > 0.3) {
        triggerStrike()
      }
    }, 5000 + Math.random() * 3000)

    return () => clearInterval(interval)
  }, [])

  // Manual drone deploy
  const handleDeployDrone = () => {
    const canvas = canvasRef.current
    if (!canvas) return

    const mapWidth = canvas.width
    const mapHeight = canvas.height

    const startCoords = generateRandomCoords(mapWidth, mapHeight)
    const targetCoords = generateRandomCoords(mapWidth, mapHeight)
    
    const newDrone: Drone = {
      id: droneIdRef.current++,
      x: startCoords.x,
      y: startCoords.y,
      targetX: targetCoords.x,
      targetY: targetCoords.y,
      active: true
    }

    setDrones(prev => [...prev, newDrone])
    setDroneCount(prev => prev - 1)

    const duration = 2000
    const startTime = Date.now()

    const animateDrone = () => {
      const elapsed = Date.now() - startTime
      const progress = Math.min(elapsed / duration, 1)

      setDrones(prev => prev.map(d => {
        if (d.id === newDrone.id) {
          return {
            ...d,
            x: startCoords.x + (targetCoords.x - startCoords.x) * progress,
            y: startCoords.y + (targetCoords.y - startCoords.y) * progress
          }
        }
        return d
      }))

      if (progress < 1) {
        requestAnimationFrame(animateDrone)
      } else {
        setDrones(prev => prev.filter(d => d.id !== newDrone.id))
        setDroneCount(prev => prev + 1)

        const newExplosion: Explosion = {
          id: explosionIdRef.current++,
          x: targetCoords.x,
          y: targetCoords.y
        }
        setExplosions(prev => [...prev, newExplosion])

        setDamageCoords({ x: targetCoords.x, y: targetCoords.y })
        setShowDamageReport(true)
        setTimeout(() => setShowDamageReport(false), 2000)

        const newStrike: Strike = {
          id: strikeIdRef.current++,
          time: formatTime(),
          coords: targetCoords,
          target: 'HOSTILE UNIT ELIMINATED'
        }
        setStrikes(prev => [newStrike, ...prev].slice(0, 10))

        setTimeout(() => {
          setExplosions(prev => prev.filter(e => e.id !== newExplosion.id))
        }, 1000)
      }
    }

    requestAnimationFrame(animateDrone)
  }

  const altitudePercent = ((altitude - 10000) / 15000) * 100

  return (
    <div className="airstrike-container">
      {/* Top Bar */}
      <div className="top-bar">
        <div className="logo">AIRSTRIKE</div>
        <div className="mission-status">
          <div className="status-indicator"></div>
          <span>Mission Status: Active</span>
        </div>
        <div className="drone-count">
          <span>🛸</span>
          <span>DRONES: {droneCount}</span>
        </div>
      </div>

      {/* Main Content */}
      <div className="main-content">
        {/* Map Container */}
        <div className="map-container" ref={mapRef}>
          {/* Radar Canvas */}
          <canvas ref={canvasRef} className="radar-canvas" />

          {/* Radar Sweep */}
          <div className="radar-sweep">
            <svg viewBox="0 0 200 200">
              <defs>
                <linearGradient id="sweepGradient" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#00ff41" stopOpacity="0" />
                  <stop offset="100%" stopColor="#00ff41" stopOpacity="0.3" />
                </linearGradient>
              </defs>
              <circle cx="100" cy="100" r="95" fill="none" stroke="#004d15" strokeWidth="0.5" />
              <circle cx="100" cy="100" r="60" fill="none" stroke="#004d15" strokeWidth="0.5" />
              <circle cx="100" cy="100" r="30" fill="none" stroke="#004d15" strokeWidth="0.5" />
              <line x1="100" y1="5" x2="100" y2="195" stroke="#004d15" strokeWidth="0.5" />
              <line x1="5" y1="100" x2="195" y2="100" stroke="#004d15" strokeWidth="0.5" />
              <g transform={`rotate(${sweepAngle}, 100, 100)`}>
                <path d="M100,100 L100,5 A95,95 0 0,1 195,100 Z" fill="url(#sweepGradient)" />
              </g>
            </svg>
          </div>

          {/* Crosshair */}
          <div className="crosshair">
            <div className="crosshair-horizontal"></div>
            <div className="crosshair-vertical"></div>
          </div>

          {/* Drones */}
          {drones.map(drone => (
            <div 
              key={drone.id}
              className="drone"
              style={{
                left: drone.x,
                top: drone.y,
                transform: 'translate(-50%, -50%)'
              }}
            >
              <div className="drone-icon">
                <div className="drone-wings"></div>
                <div className="drone-body"></div>
                <div className="drone-light"></div>
              </div>
            </div>
          ))}

          {/* Explosions */}
          {explosions.map(explosion => (
            <div 
              key={explosion.id}
              className="explosion"
              style={{
                left: explosion.x,
                top: explosion.y,
                transform: 'translate(-50%, -50%)'
              }}
            >
              <div className="explosion-core"></div>
              <div className="explosion-ring" style={{ animationDelay: '0.1s' }}></div>
              <div className="explosion-ring" style={{ animationDelay: '0.2s' }}></div>
            </div>
          ))}

          {/* Damage Report Popup */}
          {showDamageReport && (
            <div className="damage-report">
              <h3>⚠ TARGET ELIMINATED</h3>
              <div className="coords">
                COORD: {Math.round(damageCoords.x)}.{Math.round(damageCoords.y)}N
              </div>
              <div className="status">STRIKE SUCCESSFUL</div>
            </div>
          )}

          {/* HUD - Coordinates */}
          <div className="hud hud-coordinates">
            <div>LAT: {coordinates.y.toFixed(4)}N</div>
            <div>LON: {coordinates.x.toFixed(4)}E</div>
          </div>

          {/* HUD - Altitude */}
          <div className="hud hud-altitude">
            <div>ALT: {altitude.toLocaleString()} FT</div>
            <div className="altitude-bar">
              <div 
                className="altitude-fill" 
                style={{ height: `${altitudePercent}%` }}
              ></div>
            </div>
          </div>
        </div>

        {/* Strike Log Panel */}
        <div className="strike-log">
          <div className="log-header">
            ▸ STRIKE LOG <span className="blink-cursor"></span>
          </div>
          <div className="log-content">
            {strikes.length === 0 ? (
              <div className="log-entry">
                <div className="time">--:--:--</div>
                <div className="coords">WAITING FOR TARGETS...</div>
              </div>
            ) : (
              strikes.map(strike => (
                <div key={strike.id} className="log-entry">
                  <div className="time">◷ {strike.time}</div>
                  <div className="coords">
                    {Math.round(strike.coords.x)}.{Math.round(strike.coords.y)}N
                  </div>
                  <div className="target">● {strike.target}</div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Token Bar */}
      <div className="token-bar">
        <div className="token-info">
          <div className="token-name">$STRIKE</div>
          <div className="token-stats">
            <div className="token-stat">
              <span className="token-stat-label">MARKET CAP</span>
              <span className="token-stat-value">$2.4M</span>
            </div>
            <div className="token-stat">
              <span className="token-stat-label">HOLDERS</span>
              <span className="token-stat-value">1,847</span>
            </div>
            <div className="token-stat">
              <span className="token-stat-label">VOLUME (24H)</span>
              <span className="token-stat-value">$156K</span>
            </div>
          </div>
        </div>
        <div className="cta-buttons">
          <button 
            className="cta-btn cta-btn-deploy"
            onClick={handleDeployDrone}
          >
            🚀 Deploy Drone
          </button>
          <button className="cta-btn cta-btn-buy">
            💰 Buy $STRIKE
          </button>
        </div>
      </div>
    </div>
  )
}
