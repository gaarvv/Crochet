import React from 'react'
import CategoryMenu from '../Components/CategoryMenu/CategoryMenu'
import Hero from '../Components/Hero/Hero'
import NewCollections from '../Components/NewCollections/NewCollections'
import NewsLetter from '../Components/NewsLetter/NewsLetter'
import Offers from '../Components/Offers/Offers'
import OneSquare from '../Components/OneSquare/OneSquare'
import Popular from '../Components/Popular/Popular'
import ShopByColour from '../Components/ShopByColour/ShopByColour'
import YarnText from '../Components/YarnText/YarnText'
import usePageTitle from '../usePageTitle'

export const Shop = () => {
  usePageTitle()

  return (
    <>
      <Hero />
      <YarnText />
      <Popular />
      <OneSquare />
      <CategoryMenu />
      <NewCollections />
      <Offers />
      <ShopByColour />
      <NewsLetter />
    </>
  )
}
export default Shop
