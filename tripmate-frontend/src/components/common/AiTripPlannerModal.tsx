import { useState, useEffect } from 'react'
import { Sparkles, Calendar, MapPin, Users, Check, X, Compass, Loader2 } from 'lucide-react'

interface AiTripPlannerModalProps {
  isOpen: boolean
  onClose: () => void
  initialDestination?: string
}

interface ItineraryDay {
  day: number
  title: string
  activities: string[]
}

interface GeneratedPlan {
  destination: string
  duration: string
  vibe: string
  estimatedBudget: string
  stayRecommendation: string
  stayPrice: string
  diningPick: string
  days: ItineraryDay[]
}

const SAMPLE_PLANS: Record<string, GeneratedPlan> = {
  Manali: {
    destination: 'Manali, Himachal Pradesh',
    duration: '4 Days / 3 Nights',
    vibe: 'Scenic Alpine & Adventure',
    estimatedBudget: '₹18,500 per person',
    stayRecommendation: 'The Highland Resort (Luxury Mountain Chalet)',
    stayPrice: '₹5,400 / night',
    diningPick: 'Mountain View Bistro & Cafe 1947',
    days: [
      {
        day: 1,
        title: 'Arrival & Old Manali Village Strolls',
        activities: [
          'Check-in at The Highland Resort overlooking the Beas River',
          'Explore historic Hadimba Devi Temple amidst cedar woods',
          'Evening dinner and live acoustic music in Old Manali',
        ],
      },
      {
        day: 2,
        title: 'Solang Valley & Snow Point Excursion',
        activities: [
          'Morning paragliding and zorbing at Solang Valley',
          'Drive through Atal Tunnel into the panoramic Lahaul Valley',
          'Cozy alpine dinner with authentic trout and warm siddu',
        ],
      },
      {
        day: 3,
        title: 'Jogini Waterfall Trek & Vashisht Springs',
        activities: [
          'Scenic pine forest hike to Jogini Waterfalls',
          'Relax in natural geothermal sulfur springs at Vashisht',
          'Sunset shopping at Mall Road for local woolens and honey',
        ],
      },
      {
        day: 4,
        title: 'Naggar Castle & Departure',
        activities: [
          'Morning visit to historic Naggar Castle and Nicholas Roerich Gallery',
          'Riverside brunch by the Beas River before departure',
        ],
      },
    ],
  },
  Goa: {
    destination: 'Goa, India',
    duration: '3 Days / 2 Nights',
    vibe: 'Sun, Sand & Coastal Gastronomy',
    estimatedBudget: '₹14,200 per person',
    stayRecommendation: 'Sea Breeze Hotel (Beachfront Resort)',
    stayPrice: '₹7,200 / night',
    diningPick: "The Fisherman's Wharf & Thalassa",
    days: [
      {
        day: 1,
        title: 'Beach Arrival & Sunset Cocktails',
        activities: [
          'Check-in at Sea Breeze Hotel with ocean view balcony',
          'Afternoon dip in the infinity pool and beach walk',
          'Sunset dinner at Fisherman’s Wharf with Goan fish curry',
        ],
      },
      {
        day: 2,
        title: 'Old Goa Heritage & Catamaran Cruise',
        activities: [
          'Morning exploration of Basilica of Bom Jesus and Latin Quarter Fontainhas',
          'Afternoon private luxury catamaran cruise on the Mandovi River',
          'Evening beach shack music and dining under fairy lights',
        ],
      },
      {
        day: 3,
        title: 'Watersports & Departure',
        activities: [
          'Morning jet ski and paddle boarding',
          'Souvenir shopping at local spice farm and departure',
        ],
      },
    ],
  },
  Udaipur: {
    destination: 'Udaipur, Rajasthan',
    duration: '3 Days / 2 Nights',
    vibe: 'Royal Heritage & Romantic Lakes',
    estimatedBudget: '₹16,800 per person',
    stayRecommendation: 'Lakeview Palace (Lakeside Heritage Stay)',
    stayPrice: '₹8,900 / night',
    diningPick: 'Ambrai Waterfront Restaurant & Upré by 1559 AD',
    days: [
      {
        day: 1,
        title: 'City Palace & Lake Pichola Sunset Boat Ride',
        activities: [
          'Arrival and royal welcome at Lakeview Palace',
          'Guided private tour of majestic City Palace & Crystal Gallery',
          'Sunset boat cruise on Lake Pichola past Jag Mandir',
          'Candlelit dinner at Ambrai directly overlooking the lit palace',
        ],
      },
      {
        day: 2,
        title: 'Saheliyon-ki-Bari & Monsoon Palace',
        activities: [
          'Morning stroll through fountains of Saheliyon-ki-Bari',
          'Scenic drive up to Sajjangarh (Monsoon Palace) for 360° hill views',
          'Cultural Rajasthani folk dance show at Bagore Ki Haveli',
        ],
      },
      {
        day: 3,
        title: 'Artisan Markets & Lakeside Departure',
        activities: [
          'Pick up handcrafted miniature paintings and silver jewelry at Hathi Pol',
          'Traditional Mewari thali lunch before afternoon departure',
        ],
      },
    ],
  },
}

export function AiTripPlannerModal({ isOpen, onClose, initialDestination = 'Manali' }: AiTripPlannerModalProps) {
  const [destination, setDestination] = useState(initialDestination)
  const [prevInitial, setPrevInitial] = useState(initialDestination)
  const [duration, setDuration] = useState('3-4 Days')
  const [travelStyle, setTravelStyle] = useState('Romantic & Relaxing')
  const [isGenerating, setIsGenerating] = useState(false)
  const [planResult, setPlanResult] = useState<GeneratedPlan | null>(null)

  if (initialDestination !== prevInitial) {
    setPrevInitial(initialDestination)
    setDestination(initialDestination)
  }

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        onClose()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isOpen, onClose])

  if (!isOpen) return null

  const handleGenerate = (e: React.FormEvent) => {
    e.preventDefault()
    setIsGenerating(true)
    setPlanResult(null)

    // Simulate AI Generation
    setTimeout(() => {
      const match = SAMPLE_PLANS[destination] || SAMPLE_PLANS['Manali']
      setPlanResult(match)
      setIsGenerating(false)
    }, 1200)
  }

  return (
    <div className="ai-modal-overlay" onClick={onClose}>
      <div className="ai-modal-card" onClick={(e) => e.stopPropagation()}>
        {/* Modal Header */}
        <div className="ai-modal-header">
          <div className="ai-modal-title-wrap">
            <div className="ai-modal-icon-badge">
              <Sparkles size={18} />
            </div>
            <div>
              <h3 className="ai-modal-heading">TripMate AI Itinerary Planner</h3>
              <p className="ai-modal-subheading">Personalized day-by-day plans, stays, and dining in seconds</p>
            </div>
          </div>
          <button type="button" className="ai-modal-close-btn" onClick={onClose} aria-label="Close modal">
            <X size={20} />
          </button>
        </div>

        {/* Modal Body */}
        <div className="ai-modal-body">
          {/* Planner Input Form */}
          <form onSubmit={handleGenerate} className="ai-planner-form">
            <div className="ai-form-row">
              {/* Destination */}
              <div className="ai-field-block">
                <label className="ai-field-label">
                  <MapPin size={15} />
                  <span>Destination</span>
                </label>
                <select
                  value={destination}
                  onChange={(e) => setDestination(e.target.value)}
                  className="ai-select-control"
                >
                  <option value="Manali">Manali (Himachal Pradesh)</option>
                  <option value="Goa">Goa (Beaches & Heritage)</option>
                  <option value="Udaipur">Udaipur (Lakes & Palaces)</option>
                  <option value="Ooty">Ooty (Nilgiri Tea Hills)</option>
                </select>
              </div>

              {/* Duration */}
              <div className="ai-field-block">
                <label className="ai-field-label">
                  <Calendar size={15} />
                  <span>Duration</span>
                </label>
                <select
                  value={duration}
                  onChange={(e) => setDuration(e.target.value)}
                  className="ai-select-control"
                >
                  <option value="2-3 Days">Weekend (2-3 Days)</option>
                  <option value="3-4 Days">Standard (3-4 Days)</option>
                  <option value="5-7 Days">Extended (5-7 Days)</option>
                </select>
              </div>

              {/* Travel Vibe */}
              <div className="ai-field-block">
                <label className="ai-field-label">
                  <Compass size={15} />
                  <span>Travel Style</span>
                </label>
                <select
                  value={travelStyle}
                  onChange={(e) => setTravelStyle(e.target.value)}
                  className="ai-select-control"
                >
                  <option value="Romantic & Relaxing">Romantic & Relaxing</option>
                  <option value="Alpine Adventure & Thrill">Adventure & Hiking</option>
                  <option value="Heritage & Culture">Heritage & Architecture</option>
                  <option value="Foodie & Local Dining">Foodie & Gastronomy</option>
                </select>
              </div>
            </div>

            <div className="ai-submit-row">
              <button
                type="submit"
                disabled={isGenerating}
                className="ai-generate-submit-btn"
              >
                {isGenerating ? (
                  <>
                    <Loader2 size={16} className="spin-icon" />
                    <span>TripMate AI is creating your itinerary...</span>
                  </>
                ) : (
                  <>
                    <Sparkles size={16} />
                    <span>Generate AI Itinerary</span>
                  </>
                )}
              </button>
            </div>
          </form>

          {/* AI Output Section */}
          {planResult && (
            <div className="ai-plan-output">
              <div className="ai-plan-summary-banner">
                <div className="summary-col">
                  <span className="summary-badge">AI Generated Itinerary</span>
                  <h4 className="plan-dest-name">{planResult.destination}</h4>
                  <p className="plan-dest-meta">
                    {planResult.duration} • {planResult.vibe}
                  </p>
                </div>
                <div className="summary-meta-col">
                  <div className="meta-pill">Est. Budget: {planResult.estimatedBudget}</div>
                  <div className="meta-pill stay-pill">Stay: {planResult.stayRecommendation} ({planResult.stayPrice})</div>
                </div>
              </div>

              {/* Daily Timeline */}
              <div className="ai-timeline-list">
                {planResult.days.map((item) => (
                  <div key={item.day} className="timeline-day-card">
                    <div className="timeline-day-badge">Day {item.day}</div>
                    <div className="timeline-day-content">
                      <h5 className="timeline-day-title">{item.title}</h5>
                      <ul className="timeline-activities-list">
                        {item.activities.map((act, i) => (
                          <li key={i}>
                            <Check size={14} className="timeline-check-icon" />
                            <span>{act}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                ))}
              </div>

              <div className="ai-plan-footer-actions">
                <div className="plan-dining-hint">
                  <strong>Recommended Dining:</strong> {planResult.diningPick}
                </div>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => {
                    alert(`Trip to ${planResult.destination} saved to your My Trips!`)
                    onClose()
                  }}
                >
                  <Users size={14} />
                  <span>Save to My Trips</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

