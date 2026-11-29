import { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  Bed,
  UtensilsCrossed,
  Plane,
  MapPin,
  ChevronRight,
  ChevronLeft,
  Heart,
  Star,
  Sparkles,
  ArrowRight,
} from 'lucide-react'
import { ROUTES } from '@/constants/routes'
import heroLandscapeImg from '@/assets/auth-login-bg.jpg'
import { AiTripPlannerModal } from '@/components/common/AiTripPlannerModal'

// Trending Destinations Data
interface DestinationItem {
  id: string
  name: string
  location: string
  image: string
}

const TRENDING_DESTINATIONS: DestinationItem[] = [
  {
    id: 'manali',
    name: 'Manali',
    location: 'Himachal Pradesh',
    image: 'https://images.unsplash.com/photo-1626621341517-bbf3d9990a23?auto=format&fit=crop&w=800&q=80',
  },
  {
    id: 'goa',
    name: 'Goa',
    location: 'India',
    image: 'https://images.unsplash.com/photo-1512343879784-a960bf40e7f2?auto=format&fit=crop&w=800&q=80',
  },
  {
    id: 'udaipur',
    name: 'Udaipur',
    location: 'Rajasthan',
    image: 'https://images.unsplash.com/photo-1615836245337-f5b9b2303f10?auto=format&fit=crop&w=800&q=80',
  },
  {
    id: 'ooty',
    name: 'Ooty',
    location: 'Tamil Nadu',
    image: 'https://images.unsplash.com/photo-1589182373726-e4f658ab50f0?auto=format&fit=crop&w=800&q=80',
  },
]

// Recommended Stays
interface RecommendedItem {
  id: string
  title: string
  location: string
  rating: number
  reviewCount: string
  price: string
  priceUnit: string
  image: string
  category: 'hotels' | 'restaurants' | 'trips'
}

const RECOMMENDED_HOTELS: RecommendedItem[] = [
  {
    id: 'hotel-1',
    title: 'The Highland Resort',
    location: 'Manali, Himachal Pradesh',
    rating: 4.8,
    reviewCount: '1.2K',
    price: '₹5,400',
    priceUnit: '/ night',
    image: 'https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=800&q=80',
    category: 'hotels',
  },
  {
    id: 'hotel-2',
    title: 'Sea Breeze Hotel',
    location: 'Goa, India',
    rating: 4.6,
    reviewCount: '980',
    price: '₹7,200',
    priceUnit: '/ night',
    image: 'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=800&q=80',
    category: 'hotels',
  },
  {
    id: 'hotel-3',
    title: 'Lakeview Palace',
    location: 'Udaipur, Rajasthan',
    rating: 4.9,
    reviewCount: '2.1K',
    price: '₹8,900',
    priceUnit: '/ night',
    image: 'https://images.unsplash.com/photo-1542314831-068cd1dbfeeb?auto=format&fit=crop&w=800&q=80',
    category: 'hotels',
  },
  {
    id: 'hotel-4',
    title: 'Green Valley Retreat',
    location: 'Ooty, Tamil Nadu',
    rating: 4.7,
    reviewCount: '890',
    price: '₹6,300',
    priceUnit: '/ night',
    image: 'https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&w=800&q=80',
    category: 'hotels',
  },
]

const RECOMMENDED_RESTAURANTS: RecommendedItem[] = [
  {
    id: 'rest-1',
    title: 'Mountain View Bistro',
    location: 'Manali, Himachal Pradesh',
    rating: 4.8,
    reviewCount: '640',
    price: '₹1,200',
    priceUnit: '/ for two',
    image: 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=800&q=80',
    category: 'restaurants',
  },
  {
    id: 'rest-2',
    title: "The Fisherman's Wharf",
    location: 'Goa, India',
    rating: 4.7,
    reviewCount: '1.8K',
    price: '₹1,800',
    priceUnit: '/ for two',
    image: 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=800&q=80',
    category: 'restaurants',
  },
  {
    id: 'rest-3',
    title: 'Ambrai Waterfront Dining',
    location: 'Udaipur, Rajasthan',
    rating: 4.9,
    reviewCount: '3.2K',
    price: '₹2,400',
    priceUnit: '/ for two',
    image: 'https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&w=800&q=80',
    category: 'restaurants',
  },
  {
    id: 'rest-4',
    title: "Earl's Secret Glasshouse",
    location: 'Ooty, Tamil Nadu',
    rating: 4.6,
    reviewCount: '510',
    price: '₹1,400',
    priceUnit: '/ for two',
    image: 'https://images.unsplash.com/photo-1414235077428-338989a2e8c0?auto=format&fit=crop&w=800&q=80',
    category: 'restaurants',
  },
]

const RECOMMENDED_TRIPS: RecommendedItem[] = [
  {
    id: 'trip-1',
    title: 'Manali & Solang Valley Trail',
    location: '4 Days / 3 Nights',
    rating: 4.9,
    reviewCount: '420',
    price: '₹14,999',
    priceUnit: '/ person',
    image: 'https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=800&q=80',
    category: 'trips',
  },
  {
    id: 'trip-2',
    title: 'Goa Coastal Sun & Heritage',
    location: '3 Days / 2 Nights',
    rating: 4.8,
    reviewCount: '890',
    price: '₹11,499',
    priceUnit: '/ person',
    image: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=800&q=80',
    category: 'trips',
  },
  {
    id: 'trip-3',
    title: 'Royal Udaipur & Lakes Explorer',
    location: '3 Days / 2 Nights',
    rating: 4.9,
    reviewCount: '610',
    price: '₹13,500',
    priceUnit: '/ person',
    image: 'https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=800&q=80',
    category: 'trips',
  },
  {
    id: 'trip-4',
    title: 'Nilgiri Tea & Heritage Train Tour',
    location: '3 Days / 2 Nights',
    rating: 4.7,
    reviewCount: '330',
    price: '₹9,999',
    priceUnit: '/ person',
    image: 'https://images.unsplash.com/photo-1509316975850-ff9c5deb0cd9?auto=format&fit=crop&w=800&q=80',
    category: 'trips',
  },
]

// Banner Carousel Slides
const CAROUSEL_SLIDES = [
  {
    title: 'Plan Smarter Trips with TripMate AI',
    subtitle: 'Discover amazing places, book stays and restaurants, and get AI-powered travel suggestions.',
    buttonText: 'Plan a Trip with AI',
    image: heroLandscapeImg,
  },
  {
    title: 'Experience Handpicked Luxury Across India',
    subtitle: 'From mountain chalets to private beachfront villas, book your dream getaway with best price guarantee.',
    buttonText: 'Explore Stays',
    image: 'https://images.unsplash.com/photo-1542314831-068cd1dbfeeb?auto=format&fit=crop&w=1600&q=80',
  },
  {
    title: 'Curated Dining & Local Culinary Experiences',
    subtitle: 'Taste authentic regional flavors, romantic rooftop tables, and lakeside culinary journeys.',
    buttonText: 'Reserve Tables',
    image: 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=1600&q=80',
  },
  {
    title: 'Smart Itineraries Built for Your Travel Style',
    subtitle: 'Tailored day-by-day schedules with live weather, hidden gems, and seamless booking.',
    buttonText: 'Try AI Trip Planner',
    image: 'https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=1600&q=80',
  },
]

export function DashboardHomePage() {
  const [currentSlide, setCurrentSlide] = useState(0)
  const [activeCategory, setActiveCategory] = useState<'hotels' | 'restaurants' | 'trips'>('hotels')
  const [favorites, setFavorites] = useState<Record<string, boolean>>({})
  const [isAiModalOpen, setIsAiModalOpen] = useState(false)
  const [selectedDestinationForAi, setSelectedDestinationForAi] = useState('Manali')
  const navigate = useNavigate()

  // Carousel Next/Prev handlers
  const handlePrevSlide = () => {
    setCurrentSlide((prev) => (prev === 0 ? CAROUSEL_SLIDES.length - 1 : prev - 1))
  }

  const handleNextSlide = () => {
    setCurrentSlide((prev) => (prev === CAROUSEL_SLIDES.length - 1 ? 0 : prev + 1))
  }

  // Toggle favorite
  const toggleFavorite = (id: string, e: React.MouseEvent) => {
    e.stopPropagation()
    e.preventDefault()
    setFavorites((prev) => ({
      ...prev,
      [id]: !prev[id],
    }))
  }

  // Listen to custom event from sidebar
  useEffect(() => {
    const handleOpenAiPlanner = () => {
      setSelectedDestinationForAi('Manali')
      setIsAiModalOpen(true)
    }
    window.addEventListener('tripmate:open-ai-planner', handleOpenAiPlanner)
    return () => window.removeEventListener('tripmate:open-ai-planner', handleOpenAiPlanner)
  }, [])

  // Auto-advance banner carousel every 7 seconds
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentSlide((prev) => (prev === CAROUSEL_SLIDES.length - 1 ? 0 : prev + 1))
    }, 7000)
    return () => clearInterval(timer)
  }, [])

  // Active items based on tab
  const recommendedItems =
    activeCategory === 'hotels'
      ? RECOMMENDED_HOTELS
      : activeCategory === 'restaurants'
        ? RECOMMENDED_RESTAURANTS
        : RECOMMENDED_TRIPS

  return (
    <div className="dashboard-home-view">
      {/* 1. Hero Carousel Banner */}
      <div className="home-hero-banner-container">
        <div className="home-hero-banner">
          {/* Background Image */}
          <img
            src={CAROUSEL_SLIDES[currentSlide].image}
            alt={CAROUSEL_SLIDES[currentSlide].title}
            className="home-hero-bg-img"
          />
          <div className="home-hero-gradient-overlay" />

          {/* Left Arrow */}
          <button
            type="button"
            className="hero-arrow-btn hero-arrow-left"
            onClick={handlePrevSlide}
            aria-label="Previous slide"
          >
            <ChevronLeft size={22} />
          </button>

          {/* Center Content */}
          <div className="home-hero-content">
            <h1 className="home-hero-title">
              Plan Smarter Trips with <span className="hero-brand-highlight">TripMate AI</span>
            </h1>
            <p className="home-hero-subtitle">{CAROUSEL_SLIDES[currentSlide].subtitle}</p>

            <button
              type="button"
              className="home-hero-cta-btn"
              onClick={() => {
                setSelectedDestinationForAi('Manali')
                setIsAiModalOpen(true)
              }}
            >
              <Sparkles size={16} className="cta-sparkle-icon" />
              <span>{CAROUSEL_SLIDES[currentSlide].buttonText}</span>
              <ArrowRight size={16} className="cta-arrow-icon" />
            </button>
          </div>

          {/* Right Arrow */}
          <button
            type="button"
            className="hero-arrow-btn hero-arrow-right"
            onClick={handleNextSlide}
            aria-label="Next slide"
          >
            <ChevronRight size={22} />
          </button>

          {/* Bottom Pagination Dots */}
          <div className="hero-dots-indicator">
            {CAROUSEL_SLIDES.map((_, index) => (
              <button
                key={index}
                type="button"
                className={`hero-dot ${currentSlide === index ? 'active' : ''}`}
                onClick={() => setCurrentSlide(index)}
                aria-label={`Go to slide ${index + 1}`}
              />
            ))}
          </div>
        </div>
      </div>

      {/* 2. Quick Action Feature Cards (4 Cards) */}
      <section className="quick-actions-section">
        <div className="quick-actions-grid">
          {/* Action 1: Book Hotels */}
          <div
            className="quick-action-card"
            onClick={() => {
              setActiveCategory('hotels')
              navigate(ROUTES.PROPERTIES)
            }}
            role="button"
            tabIndex={0}
          >
            <div className="quick-action-icon-wrap hotel-icon-wrap">
              <Bed size={22} />
            </div>
            <div className="quick-action-text">
              <h3 className="quick-action-title">Book Hotels</h3>
              <p className="quick-action-subtitle">Find & book best stays</p>
            </div>
            <ChevronRight size={18} className="quick-action-arrow" />
          </div>

          {/* Action 2: Reserve Restaurants */}
          <div
            className="quick-action-card"
            onClick={() => {
              setActiveCategory('restaurants')
              const elem = document.getElementById('recommended-section')
              elem?.scrollIntoView({ behavior: 'smooth' })
            }}
            role="button"
            tabIndex={0}
          >
            <div className="quick-action-icon-wrap restaurant-icon-wrap">
              <UtensilsCrossed size={22} />
            </div>
            <div className="quick-action-text">
              <h3 className="quick-action-title">Reserve Restaurants</h3>
              <p className="quick-action-subtitle">Book a table at top restaurants</p>
            </div>
            <ChevronRight size={18} className="quick-action-arrow" />
          </div>

          {/* Action 3: Plan Trip with AI */}
          <div
            className="quick-action-card"
            onClick={() => {
              setSelectedDestinationForAi('Manali')
              setIsAiModalOpen(true)
            }}
            role="button"
            tabIndex={0}
          >
            <div className="quick-action-icon-wrap trip-icon-wrap">
              <Plane size={22} />
            </div>
            <div className="quick-action-text">
              <h3 className="quick-action-title">Plan Trip with AI</h3>
              <p className="quick-action-subtitle">Get personalized itineraries</p>
            </div>
            <ChevronRight size={18} className="quick-action-arrow" />
          </div>

          {/* Action 4: Explore Destinations */}
          <div
            className="quick-action-card"
            onClick={() => {
              const elem = document.getElementById('trending-destinations-section')
              elem?.scrollIntoView({ behavior: 'smooth' })
            }}
            role="button"
            tabIndex={0}
          >
            <div className="quick-action-icon-wrap explore-icon-wrap">
              <MapPin size={22} />
            </div>
            <div className="quick-action-text">
              <h3 className="quick-action-title">Explore Destinations</h3>
              <p className="quick-action-subtitle">Discover popular places</p>
            </div>
            <ChevronRight size={18} className="quick-action-arrow" />
          </div>
        </div>
      </section>

      {/* 3. Trending Destinations Section */}
      <section id="trending-destinations-section" className="home-dashboard-section">
        <div className="section-header-row">
          <h2 className="section-title">Trending Destinations</h2>
          <Link to={ROUTES.PROPERTIES} className="section-view-all-link">
            <span>View All</span>
            <ArrowRight size={16} />
          </Link>
        </div>

        <div className="destinations-grid">
          {TRENDING_DESTINATIONS.map((dest) => {
            const isFav = favorites[`dest-${dest.id}`]
            return (
              <div
                key={dest.id}
                className="destination-card"
                onClick={() => {
                  setSelectedDestinationForAi(dest.name)
                  setIsAiModalOpen(true)
                }}
              >
                <div className="destination-image-container">
                  <img src={dest.image} alt={dest.name} className="destination-img" />
                  <button
                    type="button"
                    className={`destination-fav-btn ${isFav ? 'is-favorited' : ''}`}
                    onClick={(e) => toggleFavorite(`dest-${dest.id}`, e)}
                    aria-label={`Save ${dest.name} to favorites`}
                  >
                    <Heart size={18} fill={isFav ? '#ef4444' : 'none'} stroke={isFav ? '#ef4444' : '#ffffff'} />
                  </button>
                </div>
                <div className="destination-card-footer">
                  <h3 className="destination-name">{dest.name}</h3>
                  <p className="destination-location">{dest.location}</p>
                </div>
              </div>
            )
          })}
        </div>
      </section>

      {/* 4. Recommended for You Section */}
      <section id="recommended-section" className="home-dashboard-section">
        <div className="section-header-row">
          <h2 className="section-title">Recommended for You</h2>

          {/* Filter Tabs */}
          <div className="recommended-category-tabs">
            <button
              type="button"
              className={`cat-tab-btn ${activeCategory === 'hotels' ? 'active' : ''}`}
              onClick={() => setActiveCategory('hotels')}
            >
              Hotels
            </button>
            <button
              type="button"
              className={`cat-tab-btn ${activeCategory === 'restaurants' ? 'active' : ''}`}
              onClick={() => setActiveCategory('restaurants')}
            >
              Restaurants
            </button>
            <button
              type="button"
              className={`cat-tab-btn ${activeCategory === 'trips' ? 'active' : ''}`}
              onClick={() => setActiveCategory('trips')}
            >
              Trips
            </button>
          </div>
        </div>

        {/* 4 Cards Grid */}
        <div className="recommended-grid">
          {recommendedItems.map((item) => {
            const isFav = favorites[item.id]
            return (
              <div key={item.id} className="recommended-card">
                <div className="recommended-image-wrap">
                  <img src={item.image} alt={item.title} className="recommended-img" />

                  {/* Rating Badge */}
                  <div className="card-rating-pill">
                    <Star size={13} className="star-icon" fill="#eab308" stroke="#eab308" />
                    <span className="rating-num">{item.rating}</span>
                    <span className="rating-count">({item.reviewCount})</span>
                  </div>

                  {/* Favorite Button */}
                  <button
                    type="button"
                    className={`recommended-fav-btn ${isFav ? 'is-favorited' : ''}`}
                    onClick={(e) => toggleFavorite(item.id, e)}
                    aria-label={`Favorite ${item.title}`}
                  >
                    <Heart size={18} fill={isFav ? '#ef4444' : 'none'} stroke={isFav ? '#ef4444' : '#ffffff'} />
                  </button>
                </div>

                <div className="recommended-info-body">
                  <h3 className="recommended-card-title">{item.title}</h3>
                  <p className="recommended-card-location">{item.location}</p>

                  <div className="recommended-price-row">
                    <span className="recommended-price-val">{item.price}</span>
                    <span className="recommended-price-unit">{item.priceUnit}</span>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      </section>

      {/* AI Trip Planner Modal */}
      <AiTripPlannerModal
        isOpen={isAiModalOpen}
        onClose={() => setIsAiModalOpen(false)}
        initialDestination={selectedDestinationForAi}
      />
    </div>
  )
}
export default DashboardHomePage

