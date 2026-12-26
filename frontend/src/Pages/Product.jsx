import React, { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import './Product.css'
import Item, { Price } from '../Components/Item/Item'
import { MAX_QUANTITY, useShop } from '../Context/ShopContext'
import products, { findProduct } from '../Data/products'
import usePageTitle from '../usePageTitle'
import NotFound from './NotFound'

// Same type counts most, then each shared colour.
function relatedTo(product) {
  const score = (other) =>
    (other.type === product.type ? 2 : 0) +
    other.colours.filter((colour) => product.colours.includes(colour)).length
  return products
    .filter((other) => other.id !== product.id)
    .sort((a, b) => score(b) - score(a))
    .slice(0, 4)
}

const ProductDetails = ({ product }) => {
  usePageTitle(product.name)
  const { addToCart, lines } = useShop()
  const onlySize = product.sizes.length === 1 ? product.sizes[0] : ''
  const [size, setSize] = useState(onlySize)
  const [needsSize, setNeedsSize] = useState(false)
  const [added, setAdded] = useState('')

  const add = (event) => {
    event.preventDefault()
    if (!size) return setNeedsSize(true)
    const inCart = lines.find((line) => line.id === product.id && line.size === size)?.quantity ?? 0
    if (inCart >= MAX_QUANTITY) return setAdded(`Your cart already has ${MAX_QUANTITY} of these, the most per order.`)
    addToCart(product.id, size)
    setAdded(onlySize ? 'Added to your cart.' : `Size ${size} added to your cart.`)
  }

  const pickSize = (option) => {
    setSize(option)
    setNeedsSize(false)
    setAdded('')
  }

  return (
    <>
      <div className="product">
        <img className="product-photo" src={product.image} alt={product.name} />
        <form className="product-info" onSubmit={add}>
          <h1>{product.name}</h1>
          <Price product={product} />
          <p className="product-description">{product.description}</p>

          <fieldset className="sizes" aria-describedby={needsSize ? 'size-error' : undefined}>
            <legend>Size</legend>
            <div>
              {product.sizes.map((option) => (
                <label key={option}>
                  <input type="radio" name="size" className="visually-hidden" checked={size === option} onChange={() => pickSize(option)} />
                  <span>{option}</span>
                </label>
              ))}
            </div>
            {needsSize && <p className="field-error" id="size-error" role="alert">Choose a size first.</p>}
          </fieldset>

          <button className="button">Add to cart</button>
          <p className="product-added" role="status">
            {added && <>{added} <Link className="text-link" to="/cart">Go to cart</Link></>}
          </p>
          <p className="product-custom">
            Want another colour, or a fit made to your measurements? <Link className="text-link" to="/contact">Ask us</Link>.
          </p>
          {product.photoSource && (
            <p className="product-credit">
              This is a <a href={product.photoSource} target="_blank" rel="noreferrer">stock photo{product.photoCredit ? '' : ' from Pexels'}</a>, used as an example for this demo.
              {product.photoCredit && ` ${product.photoCredit}`}
            </p>
          )}
        </form>
      </div>

      <section className="section product-related">
        <h2>Similar pieces</h2>
        <div className="product-grid">
          {relatedTo(product).map((other) => <Item key={other.id} product={other} />)}
        </div>
      </section>
    </>
  )
}

export const Product = () => {
  const { productId } = useParams()
  const product = findProduct(productId)
  // The key resets the chosen size when moving from one product to another.
  return product ? <ProductDetails key={product.id} product={product} /> : <NotFound />
}
export default Product
