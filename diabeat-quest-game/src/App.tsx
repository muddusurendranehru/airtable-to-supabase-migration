import { useState, useEffect } from 'react'
import { supabase, GamingAchievement } from './lib/supabase'
import { Trophy, Zap, Heart, Users, Star } from 'lucide-react'

function App() {
  const [achievements, setAchievements] = useState<GamingAchievement[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [connectionStatus, setConnectionStatus] = useState<'connecting' | 'connected' | 'error'>('connecting')

  useEffect(() => {
    testConnection()
  }, [])

  const testConnection = async () => {
    try {
      setLoading(true)
      setConnectionStatus('connecting')
      
      // Test Supabase connection by fetching achievements
      const { data, error } = await supabase
        .from('gaming_achievements')
        .select('*')
        .order('created_at', { ascending: true })

      if (error) {
        throw error
      }

      setAchievements(data || [])
      setConnectionStatus('connected')
      setError(null)
    } catch (err: any) {
      console.error('Supabase connection error:', err)
      setError(err.message)
      setConnectionStatus('error')
    } finally {
      setLoading(false)
    }
  }

  const getIconForCategory = (category: string) => {
    switch (category) {
      case 'milestone': return <Trophy className="w-6 h-6 text-gold-text" />
      case 'streak': return <Zap className="w-6 h-6 text-primary-600" />
      case 'health': return <Heart className="w-6 h-6 text-green-500" />
      case 'social': return <Users className="w-6 h-6 text-blue-500" />
      default: return <Star className="w-6 h-6 text-gray-500" />
    }
  }

  return (
    <div style={{ minHeight: '100vh', background: 'linear-gradient(135deg, #f0f9ff 0%, #f7fee7 100%)', padding: '16px' }}>
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 style={{ 
            fontSize: '36px', 
            fontFamily: "'Orbitron', monospace", 
            fontWeight: 'bold', 
            color: '#1f2937',
            marginBottom: '8px'
          }}>
            🎮 DiaBeat Quest
          </h1>
          <p style={{ 
            fontSize: '18px', 
            color: '#4b5563',
            fontFamily: "'Inter', sans-serif"
          }}>
            Level Up Your Health, Unlock Your Future
          </p>
        </div>

        {/* Connection Status */}
        <div className="quest-card mb-8">
          <div className="flex items-center justify-between">
            <h2 style={{ 
              fontSize: '20px', 
              fontFamily: "'Orbitron', monospace", 
              fontWeight: '600'
            }}>
              🔌 Database Connection
            </h2>
            <div className={`health-badge ${
              connectionStatus === 'connected' ? 'good' : 
              connectionStatus === 'error' ? 'danger' : 'warning'
            }`}>
              {connectionStatus === 'connected' && '✅ Connected'}
              {connectionStatus === 'connecting' && '⏳ Connecting...'}
              {connectionStatus === 'error' && '❌ Connection Failed'}
            </div>
          </div>
          
          {error && (
            <div style={{ 
              marginTop: '16px', 
              padding: '16px', 
              background: '#fef2f2', 
              border: '1px solid #fecaca', 
              borderRadius: '8px'
            }}>
              <p style={{ color: '#b91c1c', fontWeight: '500' }}>Error:</p>
              <p style={{ color: '#dc2626', fontSize: '14px' }}>{error}</p>
              <button 
                onClick={testConnection}
                style={{ 
                  marginTop: '8px', 
                  color: '#dc2626', 
                  textDecoration: 'underline',
                  fontSize: '14px',
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer'
                }}
              >
                Try Again
              </button>
            </div>
          )}
        </div>

        {/* Gaming Achievements Test */}
        <div className="quest-card">
          <h2 style={{ 
            fontSize: '24px', 
            fontFamily: "'Orbitron', monospace", 
            fontWeight: '600',
            marginBottom: '16px',
            display: 'flex',
            alignItems: 'center'
          }}>
            🏆 Gaming Achievements
            <span style={{ 
              marginLeft: '8px', 
              fontSize: '14px', 
              background: '#dbeafe', 
              color: '#1d4ed8',
              padding: '4px 8px',
              borderRadius: '20px'
            }}>
              {achievements.length} loaded
            </span>
          </h2>

          {loading ? (
            <div style={{ 
              display: 'flex', 
              alignItems: 'center', 
              justifyContent: 'center', 
              padding: '32px 0'
            }}>
              <div className="animate-spin" style={{ 
                width: '32px', 
                height: '32px', 
                border: '2px solid #3b82f6',
                borderTop: '2px solid transparent',
                borderRadius: '50%'
              }}></div>
              <span style={{ marginLeft: '12px', color: '#4b5563' }}>Loading achievements...</span>
            </div>
          ) : achievements.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {achievements.map((achievement) => (
                <div key={achievement.id} style={{ 
                  background: 'linear-gradient(135deg, white 0%, #f9fafb 100%)',
                  borderRadius: '8px',
                  padding: '16px',
                  border: '1px solid #e5e7eb',
                  transition: 'all 0.3s ease'
                }}>
                  <div className="flex items-start space-x-3">
                    {getIconForCategory(achievement.category)}
                    <div style={{ flex: 1 }}>
                      <h3 style={{ 
                        fontFamily: "'Orbitron', monospace", 
                        fontWeight: '600',
                        color: '#1f2937'
                      }}>
                        {achievement.achievement_name}
                      </h3>
                      <p style={{ 
                        fontSize: '14px', 
                        color: '#4b5563', 
                        marginTop: '4px'
                      }}>
                        {achievement.achievement_description}
                      </p>
                      <div style={{ 
                        display: 'flex', 
                        alignItems: 'center', 
                        gap: '16px',
                        marginTop: '12px'
                      }}>
                        <span className="health-badge good">
                          🪙 {achievement.token_reward} Gold
                        </span>
                        <span className="health-badge warning">
                          ⚡ {achievement.xp_reward} XP
                        </span>
                        <span style={{ 
                          fontSize: '12px', 
                          color: '#6b7280', 
                          textTransform: 'capitalize'
                        }}>
                          {achievement.category}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div style={{ 
              textAlign: 'center', 
              padding: '32px 0', 
              color: '#6b7280'
            }}>
              <div style={{ 
                width: '48px', 
                height: '48px', 
                margin: '0 auto 12px',
                color: '#d1d5db'
              }}>
                🏆
              </div>
              <p>No achievements found. Check database setup.</p>
            </div>
          )}
        </div>

        {/* Success Message */}
        {connectionStatus === 'connected' && (
          <div style={{ 
            marginTop: '32px', 
            padding: '24px',
            background: 'linear-gradient(135deg, #eff6ff 0%, #f7fee7 100%)',
            borderRadius: '12px',
            border: '1px solid #c7d2fe'
          }}>
            <h3 style={{ 
              fontFamily: "'Orbitron', monospace", 
              fontWeight: '600',
              color: '#1d4ed8',
              marginBottom: '8px'
            }}>
              🚀 Connection Successful!
            </h3>
            <p style={{ color: '#2563eb', marginBottom: '16px' }}>
              Your DiaBeat Quest database is connected and working perfectly. Ready to build the gaming system!
            </p>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4" style={{ fontSize: '14px' }}>
              <div style={{ textAlign: 'center' }}>
                <div style={{ 
                  width: '32px', 
                  height: '32px', 
                  background: '#dbeafe',
                  borderRadius: '50%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  margin: '0 auto 8px'
                }}>
                  🎮
                </div>
                <span style={{ color: '#1d4ed8' }}>Gaming System</span>
              </div>
              <div style={{ textAlign: 'center' }}>
                <div style={{ 
                  width: '32px', 
                  height: '32px', 
                  background: '#dcfce7',
                  borderRadius: '50%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  margin: '0 auto 8px'
                }}>
                  ❤️
                </div>
                <span style={{ color: '#16a34a' }}>Health Tracking</span>
              </div>
              <div style={{ textAlign: 'center' }}>
                <div style={{ 
                  width: '32px', 
                  height: '32px', 
                  background: '#f3e8ff',
                  borderRadius: '50%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  margin: '0 auto 8px'
                }}>
                  📝
                </div>
                <span style={{ color: '#9333ea' }}>Content System</span>
              </div>
              <div style={{ textAlign: 'center' }}>
                <div style={{ 
                  width: '32px', 
                  height: '32px', 
                  background: '#fed7aa',
                  borderRadius: '50%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  margin: '0 auto 8px'
                }}>
                  👥
                </div>
                <span style={{ color: '#ea580c' }}>Lead Capture</span>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

export default App