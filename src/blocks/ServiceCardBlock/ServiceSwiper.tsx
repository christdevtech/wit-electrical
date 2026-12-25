'use client'

import React, { useRef } from 'react'
import { Swiper, SwiperSlide } from 'swiper/react'
import { Navigation, Pagination, Autoplay } from 'swiper/modules'
import type { Swiper as SwiperType } from 'swiper'
import 'swiper/css'
import 'swiper/css/pagination'
import type { Service } from '@/payload-types'
import type { CardStyle } from '@/components/Card'
import { ServiceCard } from './ServiceCard'
import { ChevronLeft, ChevronRight } from 'lucide-react'

type Props = {
  services: Service[]
  cardStyle: CardStyle
}

export const ServiceSwiper: React.FC<Props> = ({ services, cardStyle }) => {
  const swiperRef = useRef<SwiperType | null>(null)

  return (
    <div className="site-service-carousel relative">
      <Swiper
        modules={[Navigation, Pagination, Autoplay]}
        spaceBetween={24}
        slidesPerView={1}
        pagination={{ clickable: true }}
        autoplay={{
          delay: 5000,
          disableOnInteraction: false,
          pauseOnMouseEnter: true,
        }}
        loop={services.length > 3}
        breakpoints={{
          640: {
            slidesPerView: 2,
          },
          1024: {
            slidesPerView: 3,
          },
        }}
        onSwiper={(swiper) => {
          swiperRef.current = swiper
        }}
        className="w-full !pb-16"
      >
        {services.map((service, index) => (
          <SwiperSlide key={service.id || index} className="h-auto">
            <ServiceCard service={service} style={cardStyle} />
          </SwiperSlide>
        ))}
      </Swiper>

      {services.length > 1 && (
        <div className="site-service-carousel__controls">
          <button type="button" onClick={() => swiperRef.current?.slidePrev()}
            className="site-carousel-button" aria-label="Previous service">
            <ChevronLeft size={20} aria-hidden="true" />
          </button>
          <button type="button" onClick={() => swiperRef.current?.slideNext()}
            className="site-carousel-button" aria-label="Next service">
            <ChevronRight size={20} aria-hidden="true" />
          </button>
        </div>
      )}
    </div>
  )
}
