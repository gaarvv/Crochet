import React from 'react'
import { useNavigate } from 'react-router-dom'
import './CategoryMenu.css'
import { findProduct } from '../../Data/products'
import FlowingMenu from '../ReactBits/FlowingMenu'

const photos = (...ids) => ids.map((id) => findProduct(id).image)

const ITEMS = [
  { text: 'Women', link: '/womens', images: photos(8, 46, 5, 12) },
  { text: 'Men', link: '/mens', images: photos(17, 50, 22, 52) },
  { text: 'Kids', link: '/kids', images: photos(57, 58, 60, 59) },
  { text: 'Toys', link: '/toys', images: photos(66, 73, 62, 67) },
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
        bgColor="#ff9dc0"
        textColor="#4b1238"
        borderColor="rgba(75, 18, 56, 0.25)"
        marqueeBgColor="#fff0a8"
        marqueeTextColor="#b8175f"
      />
    </section>
  )
}
export default CategoryMenu
