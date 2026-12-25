import React from 'react'
import './YarnText.css'
import CurvedLoop from '../ReactBits/CurvedLoop'

export const YarnText = () => {
  return (
    <div className="yarn-text">
      <CurvedLoop
        marqueeText="Loop, pull through, repeat"
        separator="✽"
        separatorColor="#d25f84"
        color="#0f4a38"
        shape="wave"
        curveAmount={190}
        fontSize={92}
        fontWeight={850}
        speed={1.1}
        scrollBoost={0.5}
      />
    </div>
  )
}
export default YarnText
