import React from 'react'
import { useNavigate } from 'react-router-dom'
import './CategoryMenu.css'
import { findProduct } from '../../Data/products'
import FlowingMenu from '../ReactBits/FlowingMenu'

const photos = (...ids) => ids.map((id) => findProduct(id).image)

const ITEMS = [
  { text: 'Women', link: '/womens', images: photos(8, 46, 5, 12) },
  { text: 'Men', link: '/mens', images: photos(15, 22, 9, 1) },
  { text: 'Kids', link: '/kids', marquee: 'Ask for a small one' },
  { text: 'Toys', link: '/toys', marquee: 'Tell us the animal' },
]

export const CategoryMenu = () => {
  const navigate = useNavigate()

  // The menu renders plain links. Route ordinary clicks in the app, and leave
  // modified clicks (new tab, new window) to the browser.
  const onItemClick = (item, index, event) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    event.preventDefault()
    navigate(item.link)
  }

  return (
    <section className="category-menu">
      <FlowingMenu
        items={ITEMS}
        onItemClick={onItemClick}
        ariaLabel="Shop by category"
        align="left"
        direction="alternate"
        imageShape="rounded"
        speed={90}
        bgColor="#0f4a38"
        textColor="#f8eeb1"
        borderColor="rgba(248, 238, 177, 0.3)"
        marqueeBgColor="#f7d0d8"
        marqueeTextColor="#0f4a38"
      />
    </section>
  )
}
export default CategoryMenu
