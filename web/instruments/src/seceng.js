// svg elements
var svg
var eng1n2, eng1ff, eng1OilPress, eng1OilTemp, eng1Vib
var eng2n2, eng2ff, eng2OilPress, eng2OilTemp, eng2Vib

document.getElementById('seceng').addEventListener("load", function () {
    svg = document.getElementById('seceng').contentDocument

    eng1n2 = {
        staticArc: svg.getElementById('eng1n2'),
        pointerFilledBg: svg.getElementById('eng1n2bg'),
        pointer: svg.getElementById('eng1n2line'),
        numericValue: svg.getElementById('eng1n2N'),
        numericValueBox: svg.getElementById('eng1n2NBox')
    }

    eng2n2 = {
        staticArc: svg.getElementById('eng2n2'),
        pointerFilledBg: svg.getElementById('eng2n2bg'),
        pointer: svg.getElementById('eng2n2line'),
        numericValue: svg.getElementById('eng2n2N'),
        numericValueBox: svg.getElementById('eng2n2NBox')
    }

    eng1ff = svg.getElementById('eng1ff')
    eng2ff = svg.getElementById('eng2ff')

    eng1OilPress = {
        orangeMarker: svg.getElementById('eng1oilpressOrange'),
        pointer: svg.getElementById('eng1oilpressArr'),
        numericValue: svg.getElementById('eng1oilpress'),
        numericValueBox: svg.getElementById('eng1oilpressBox')
    }

    eng2OilPress = {
        orangeMarker: svg.getElementById('eng2oilpressOrange'),
        pointer: svg.getElementById('eng2oilpressArr'),
        numericValue: svg.getElementById('eng2oilpress'),
        numericValueBox: svg.getElementById('eng2oilpressBox')
    }

    eng1OilTemp = {
        pointer: svg.getElementById('eng1oiltempArr'),
        numericValue: svg.getElementById('eng1oiltemp'),
        numericValueBox: svg.getElementById('eng1oiltempBox')
    }

    eng2OilTemp = {
        pointer: svg.getElementById('eng2oiltempArr'),
        numericValue: svg.getElementById('eng2oiltemp'),
        numericValueBox: svg.getElementById('eng2oiltempBox')
    }

    eng1Vib = {
        numericValue: svg.getElementById('eng1vib'),
        pointer: svg.getElementById('eng1vibArr')
    }

    eng2Vib = {
        numericValue: svg.getElementById('eng2vib'),
        pointer: svg.getElementById('eng2vibArr')
    }
})

module.exports = function (p) {
    if (!svg) return

    engn2(p.dataEng1N2Percent, eng1n2, 260, 110)
    engn2(p.dataEng2N2Percent, eng2n2, 540, 110)

    engff(p.gcEng1FuelFlow, eng1ff)
    engff(p.gcEng2FuelFlow, eng2ff)

    engOilPress(p.dataEng1OilPress, p.gcEng1OilPressOrng, eng1OilPress)
    engOilPress(p.dataEng2OilPress, p.gcEng2OilPressOrng, eng2OilPress)

    engOilTemp(p.dataEng1OilTemp, eng1OilTemp)
    engOilTemp(p.dataEng2OilTemp, eng2OilTemp)

    engvib(p.gcEng1Vib, eng1Vib)
    engvib(p.gcEng1Vib, eng2Vib)
}

function engn2(n2DataValue, svg, x, y) {
    // N2 label
    if (n2DataValue == '' || typeof n2DataValue == "undefined") n2DataValue = 0
    svg.numericValue.textContent = parseFloat(n2DataValue).toFixed(1)

    // N2 pointer
    var _n2Angle = 210 * n2DataValue / 105 // max
    if (_n2Angle > 210) _n2Angle = 210
    //svg.staticArc.setAttribute('d', describeArc(260, 110, 90, 90, 300)) // hardcoded in svg
    svg.pointerFilledBg.setAttribute('d', describeArc(x, y, 90, 90, 90 + _n2Angle) + ' L ' + x + ',' + y + ' Z')
    svg.pointer.setAttribute('transform', 'rotate(' + _n2Angle + ' ' + x + ' ' + y + ')')

    // overpeed
    if (n2DataValue >= 105) { // red
        svg.numericValue.style.fill = 'red'
        svg.numericValueBox.style.stroke = 'red'
        svg.pointerFilledBg.style.fill = '#900'
        svg.pointer.style.stroke = 'red'
        svg.staticArc.style.stroke = 'red'
    } else {
        svg.numericValue.style.fill = 'white'
        svg.numericValueBox.style.stroke = 'white'
        svg.pointerFilledBg.style.fill = '#333'
        svg.pointer.style.stroke = 'white'
        svg.staticArc.style.stroke = 'white'
    }
}

function engff(fuelFlowDataValue, ff) {
    if (fuelFlowDataValue == '') fuelFlowDataValue = -1
    if (fuelFlowDataValue > 9.99) fuelFlowDataValue = 9.99
    if (fuelFlowDataValue > -1) {
        ff.textContent = parseFloat(fuelFlowDataValue).toFixed(2)
    } else {
        ff.textContent = ''
    }
}

function engOilPress(oilPressDataValue, oilPressOrangeDataValue, svg) {
    if (oilPressDataValue == '' || typeof oilPressDataValue == "undefined") {
        svg.numericValue.textContent = ''
        svg.orangeMarker.style.display = 'none'
        return
    }

    oilPressDataValue = parseFloat(oilPressDataValue || 0)
    svg.numericValue.textContent = oilPressDataValue.toFixed()

    var _oilTempOffset = 120 * (oilPressDataValue - 13) / (100 - 13) // max - min
    if (_oilTempOffset > 120) _oilTempOffset = 120
    if (_oilTempOffset < 0) _oilTempOffset = 0
    svg.pointer.setAttribute('transform', 'translate(0 ' + (60 - _oilTempOffset) + ')')

    oilPressOrangeDataValue = parseFloat(oilPressOrangeDataValue || 0)
    var _oilTempOrangeOffset = 120 * (oilPressOrangeDataValue - 13) / (100 - 13) // max - min
    if (_oilTempOrangeOffset > 120) _oilTempOrangeOffset = 120
    if (_oilTempOrangeOffset < 0) _oilTempOrangeOffset = 0
    svg.orangeMarker.style.display = (_oilTempOrangeOffset == 0 || _oilTempOrangeOffset == 120) ? 'none' : 'block'
    svg.orangeMarker.setAttribute('transform', 'translate(0 ' + (60 - _oilTempOrangeOffset) + ')')

    if (oilPressDataValue <= 13) { // red
        svg.numericValue.style.fill = 'red'
        svg.numericValueBox.style.stroke = 'red'
        svg.pointer.style.fill = 'red'

    } else if (oilPressDataValue <= oilPressOrangeDataValue) { // orange
        svg.numericValue.style.fill = 'orange'
        svg.numericValueBox.style.stroke = 'orange'
        svg.pointer.style.fill = 'orange'

    } else {
        svg.numericValue.style.fill = 'white'
        svg.numericValueBox.style.stroke = 'white'
        svg.pointer.style.fill = 'white'
    }
}

function engOilTemp(oilTempDataValue, svg) {
    if (oilTempDataValue == '' || typeof oilTempDataValue == "undefined") {
        svg.numericValue.textContent = ''
        return
    }

    oilTempDataValue = parseFloat(oilTempDataValue || 0)
    svg.numericValue.textContent = oilTempDataValue.toFixed()

    var _oilTempOffset = 120 * oilTempDataValue / 155 // max
    if (_oilTempOffset > 120) _oilTempOffset = 120
    if (_oilTempOffset < 0) _oilTempOffset = 0
    svg.pointer.setAttribute('transform', 'translate(0 ' + (60 - _oilTempOffset) + ')')

    if (oilTempDataValue >= 155) { // red
        svg.numericValue.style.fill = 'red'
        svg.numericValueBox.style.stroke = 'red'
        svg.pointer.style.fill = 'red'

    } else if (oilTempDataValue >= 140) { // orange
        svg.numericValue.style.fill = 'orange'
        svg.numericValueBox.style.stroke = 'orange'
        svg.pointer.style.fill = 'orange'

    } else {
        svg.numericValue.style.fill = 'white'
        svg.numericValueBox.style.stroke = 'white'
        svg.pointer.style.fill = 'white'
    }
}

function engvib(vibDataValue, svg) {
    vibDataValue = parseFloat(vibDataValue || 0)
    svg.numericValue.textContent = vibDataValue.toFixed(1)

    var _vibOffset = 120 * vibDataValue / 5 // max
    if (_vibOffset > 120) _vibOffset = 120
    if (_vibOffset < 0) _vibOffset = 0
    svg.pointer.setAttribute('transform', 'translate(0 ' + (60 - _vibOffset) + ')')
}

// http://stackoverflow.com/questions/5736398/how-to-calculate-the-svg-path-for-an-arc-of-a-circle

function polarToCartesian(centerX, centerY, radius, angleInDegrees) {
    var angleInRadians = (angleInDegrees - 90) * Math.PI / 180.0

    return {
        x: centerX + (radius * Math.cos(angleInRadians)),
        y: centerY + (radius * Math.sin(angleInRadians))
    }
}

function describeArc(x, y, radius, startAngle, endAngle) {

    var start = polarToCartesian(x, y, radius, endAngle)
    var end = polarToCartesian(x, y, radius, startAngle)

    var largeArcFlag = endAngle - startAngle <= 180 ? "0" : "1"

    var d = [
        "M", start.x, start.y,
        "A", radius, radius, 0, largeArcFlag, 0, end.x, end.y
    ].join(" ")

    return d
}