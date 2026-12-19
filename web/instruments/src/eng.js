// svg elements
var svg
var tatVal, mode, selTemp
var eng1n1, eng1n1bg, eng1n1line, eng1n1arcgr, eng1n1arc, eng1n1cmd, eng1n1act, eng1n1set, eng1n1N, eng1n1NBox, eng1rev, eng1tai
var eng1egt, eng1egtbg, eng1egtline, eng1egtN, eng1egtNBox, eng1calc, eng1egtStartLimit, eng1failFlag
var eng1ff
var eng2n1, eng2n1bg, eng2n1line, eng2n1arcgr, eng2n1arc, eng2n1cmd, eng2n1act, eng2n1set, eng2n1N, eng2n1NBox, eng2rev, eng2tai
var eng2egt, eng2egtbg, eng2egtline, eng2egtN, eng2egtNBox, eng2calc, eng2egtStartLimit, eng2failFlag
var eng2ff
var eng1startValveOpen, eng1oilFilterBypass, eng1lowOilPressure
var eng2startValveOpen, eng2oilFilterBypass, eng2lowOilPressure
var fuelLeft, fuelLeftVal, fuelLeftLow, fuelLeftImbal
var fuelCenter, fuelCenterVal, fuelCenterConfig
var fuelRight, fuelRightVal, fuelRightLow, fuelRightImbal
var fuelTotalVal
var eng1run, eng2run
var paused

document.getElementById('prieng').addEventListener("load", function () {
    svg = document.getElementById('prieng').contentDocument

    tatVal = svg.getElementById('tatVal')
    mode = svg.getElementById('mode')
    selTemp = svg.getElementById('selTemp')
    
    paused = svg.getElementById('paused')

    // eng1
    eng1n1 = svg.getElementById('eng1n1')
    eng1n1bg = svg.getElementById('eng1n1bg')
    eng1n1line = svg.getElementById('eng1n1line')

    eng1n1arcgr = svg.getElementById('eng1n1arcgr')
    eng1n1arc = svg.getElementById('eng1n1arc')
    eng1n1cmd = svg.getElementById('eng1n1cmd')
    eng1n1act = svg.getElementById('eng1n1act')
    eng1n1set = svg.getElementById('eng1n1set')

    eng1egt = svg.getElementById('eng1egt')
    eng1egtbg = svg.getElementById('eng1egtbg')
    eng1egtline = svg.getElementById('eng1egtline')

    eng1n1N = svg.getElementById('eng1n1N')
    eng1n1NBox = svg.getElementById('eng1n1NBox')
    eng1egtN = svg.getElementById('eng1egtN')
    eng1egtNBox = svg.getElementById('eng1egtNBox')
    eng1ff = svg.getElementById('eng1ff')

    eng1rev = svg.getElementById('eng1rev')
    eng1tai = svg.getElementById('eng1tai')
    eng1calc = svg.getElementById('eng1calc')

    eng1startValveOpen = svg.getElementById('eng1startValveOpen')
    eng1oilFilterBypass = svg.getElementById('eng1oilFilterBypass')
    eng1lowOilPressure = svg.getElementById('eng1lowOilPressure')
    eng1egtStartLimit = svg.getElementById('eng1egtStartLimit')
    eng1failFlag = svg.getElementById('eng1failFlag')

    // eng2
    eng2n1 = svg.getElementById('eng2n1')
    eng2n1bg = svg.getElementById('eng2n1bg')
    eng2n1line = svg.getElementById('eng2n1line')

    eng2n1arcgr = svg.getElementById('eng2n1arcgr')
    eng2n1arc = svg.getElementById('eng2n1arc')
    eng2n1cmd = svg.getElementById('eng2n1cmd')
    eng2n1act = svg.getElementById('eng2n1act')
    eng2n1set = svg.getElementById('eng2n1set')

    eng2egt = svg.getElementById('eng2egt')
    eng2egtbg = svg.getElementById('eng2egtbg')
    eng2egtline = svg.getElementById('eng2egtline')

    eng2n1N = svg.getElementById('eng2n1N')
    eng2n1NBox = svg.getElementById('eng2n1NBox')
    eng2egtN = svg.getElementById('eng2egtN')
    eng2egtNBox = svg.getElementById('eng2egtNBox')
    eng2ff = svg.getElementById('eng2ff')

    eng2rev = svg.getElementById('eng2rev')
    eng2tai = svg.getElementById('eng2tai')
    eng2calc = svg.getElementById('eng2calc')

    eng2startValveOpen = svg.getElementById('eng2startValveOpen')
    eng2oilFilterBypass = svg.getElementById('eng2oilFilterBypass')
    eng2lowOilPressure = svg.getElementById('eng2lowOilPressure')
    eng2egtStartLimit = svg.getElementById('eng2egtStartLimit')
    eng2failFlag = svg.getElementById('eng2failFlag')

    // fuel
    fuelLeft = svg.getElementById('fuelLeft')
    fuelLeftVal = svg.getElementById('fuelLeftVal')
    fuelLeftLow = svg.getElementById('fuelLeftLow')
    fuelLeftImbal = svg.getElementById('fuelLeftImbal')
    fuelCenter = svg.getElementById('fuelCenter')
    fuelCenterVal = svg.getElementById('fuelCenterVal')
    fuelCenterConfig = svg.getElementById('fuelCenterConfig')
    fuelRight = svg.getElementById('fuelRight')
    fuelRightVal = svg.getElementById('fuelRightVal')
    fuelRightLow = svg.getElementById('fuelRightLow')
    fuelRightImbal = svg.getElementById('fuelRightImbal')
    fuelTotalVal = svg.getElementById('fuelTotalVal')
})

module.exports = function (p, isComplete) {
    if (!svg) return

    if (p.dataTatC == '') {
        tatVal.textContent = ''
    } else {
        var tat = parseFloat(p.dataTatC)
        if (tat >= 0) {
            tatVal.textContent = '+' + tat.toFixed() + 'c'
        } else {
            tatVal.textContent = tat.toFixed() + 'c'
        }
    }

    mode.textContent = p.gcEngsMode

    if (p.cduN1SelTemp == '') {
        selTemp.textContent = ''
    } else {
        var sel = parseFloat(p.cduN1SelTemp)
        if (sel >= 0) {
            selTemp.textContent = '+' + sel.toFixed() + 'c'
        } else {
            selTemp.textContent = sel.toFixed() + 'c'
        }
    }

    eng1startValveOpen.style.display = p.gcEng1StartValOpen == 1 ? 'block' : 'none'
    eng2startValveOpen.style.display = p.gcEng2StartValOpen == 1 ? 'block' : 'none'
    eng1oilFilterBypass.style.display = p.gcEng1OilFilterByps == 1 ? 'block' : 'none'
    eng2oilFilterBypass.style.display = p.gcEng2OilFilterByps == 1 ? 'block' : 'none'
    eng1lowOilPressure.style.display = p.gcEng1LowOilPress == 1 ? 'block' : 'none'
    eng2lowOilPressure.style.display = p.gcEng2LowOilPress == 1 ? 'block' : 'none'

    engn1(p.dataEng1N1Percent, p.gcEng1N1Trend, p.overheadEngAIceLSw, p.gcEng1Rev, 130, 150,
        eng1n1, eng1n1bg, eng1n1line, eng1n1N, eng1n1NBox, eng1n1arc, eng1n1cmd, eng1n1act, eng1n1arcgr, eng1n1set, eng1rev, eng1tai,
        p.gcEngsN1Calculated, eng1calc)

    engn1(p.dataEng2N1Percent, p.gcEng2N1Trend, p.overheadEngAIceRSw, p.gcEng2Rev, 410, 150,
        eng2n1, eng2n1bg, eng2n1line, eng2n1N, eng2n1NBox, eng2n1arc, eng2n1cmd, eng2n1act, eng2n1arcgr, eng2n1set, eng2rev, eng2tai,
        p.gcEngsN1Calculated, eng2calc)

    engegt(p.dataEng1Egt, 130, 350, eng1egt, eng1egtbg, eng1egtline, eng1egtN, eng1egtNBox)
    engegt(p.dataEng2Egt, 410, 350, eng2egt, eng2egtbg, eng2egtline, eng2egtN, eng2egtNBox)

    engff(p.gcEng1FuelFlow, eng1ff)
    engff(p.gcEng2FuelFlow, eng2ff)

    // EGT start limit indication
    if (p.dataOnGround == 1 && p.dataEng1N2Percent > 1.5 && p.gcEng1StartValOpen == 1) {
        eng1egtStartLimit.style.display = 'block'
    } else {
        eng1egtStartLimit.style.display = 'none'
    }
    if (p.dataOnGround == 1 && p.dataEng2N2Percent > 1.5 && p.gcEng2StartValOpen == 1) {
        eng2egtStartLimit.style.display = 'block'
    } else {
        eng2egtStartLimit.style.display = 'none'
    }

    // ENG FAIL indication
    if (p.dataEng1N2Percent > 50) { eng1run = 1 }
    if (p.dataEng1N2Percent < 2 && p.dataOnGround == 1) { eng1run = 0 }
    if (p.dataEng2N2Percent > 50) { eng2run = 1 }
    if (p.dataEng2N2Percent < 2 && p.dataOnGround == 1 ) { eng2run = 0 }

    if (eng1run == 1 && p.dataEng1N2Percent < 50 && p.dataLIdleCutoff == 1 && p.pedestalEng1DischSel == 0) {
        eng1failFlag.style.display = 'block'
    } else {
        eng1failFlag.style.display = 'none'
    }
    if (eng2run == 1 && p.dataEng2N2Percent < 50 && p.dataRIdleCutoff == 1 && p.pedestalEng2DischSel == 0) {
        eng2failFlag.style.display = 'block'
    } else {
        eng2failFlag.style.display = 'none'
    }

    // fuel

    fuelLeftLow.style.display = p.gcFuelLLow == 1 ? 'block' : 'none'
    fuelLeftImbal.style.display = p.gcFuelLImbal == 1 && p.gcFuelLLow != 1 ? 'block' : 'none'
    fuelLeft.style.fill = p.gcFuelLLow == 1 || p.gcFuelLImbal == 1 ? 'orange' : 'white'
    fuelLeftVal.textContent = (parseFloat(p.dataFuelWeightL || 0) * 0.0004536).toFixed(2)

    fuelRightLow.style.display = p.gcFuelRLow == 1 ? 'block' : 'none'
    fuelRightImbal.style.display = p.gcFuelRImbal == 1 && p.gcFuelRLow != 1 ? 'block' : 'none'
    fuelRight.style.fill = p.gcFuelRLow == 1 || p.gcFuelRImbal == 1 ? 'orange' : 'white'
    fuelRightVal.textContent = (parseFloat(p.dataFuelWeightR || 0) * 0.0004536).toFixed(2)

    fuelCenterConfig.style.display = p.gcFuelConfig == 1 ? 'block' : 'none'
    fuelCenter.style.fill = p.gcFuelConfig == 1 ? 'orange' : 'white'
    fuelCenterVal.textContent = (parseFloat(p.dataFuelWeightC || 0) * 0.0004536).toFixed(2)
    fuelTotalVal.textContent =
        ((parseFloat(p.dataFuelWeightL || 0) +
            parseFloat(p.dataFuelWeightC || 0) +
            parseFloat(p.dataFuelWeightR || 0)) * 0.0004536).toFixed(1)

    // paused
    if (parseFloat(p.dataPaused || 1) == 0) {
        paused.style.display = 'none'
    } else {
        paused.style.display = (Date.now() % 800) > 300 ? 'block' : 'none'
    }

    if (isComplete) {
        // additional elements
    }
}

function engn1(n1DataValue, n1TrendValue, antiIce, engRev, x, y,
    staticArc, pointerFilledBg, pointer, numericValue, numericValueBox,
    cmdactDiffArc, cmdactDiffCmd, cmdactDiffActual, cmdactDiffGroup,
    n1set, rev, tai, n1Calculated, n1calc) {

    // N1 label
    if (n1DataValue == '') n1DataValue = 0
    numericValue.textContent = parseFloat(n1DataValue).toFixed(1)

    // N1 pointer
    var _n1Angle = 210 * n1DataValue / 104 // max
    if (_n1Angle > 210) _n1Angle = 210
    //staticArc.setAttribute('d', describeArc(x, y, 90, 90, 300)) // hardcoded in svg
    pointerFilledBg.setAttribute('d', describeArc(x, y, 90, 90, 90 + _n1Angle) + ' L ' + x + ',' + y + ' Z')
    pointer.setAttribute('transform', 'rotate(' + _n1Angle + ' ' + x + ' ' + y + ')')

    // var arcgr_1 = false
    if (n1TrendValue >= 0 && n1DataValue >= 19.97) {
        var _n1Trend = 210 * n1TrendValue / 104
        if (_n1Trend > 210) _n1Trend = 210
        if (Math.min(104, n1TrendValue) < Math.min(104, n1DataValue)) {
            cmdactDiffArc.setAttribute('d', describeArc(x, y, 100, 90 + _n1Trend, 90 + _n1Angle))
        } else {
            cmdactDiffArc.setAttribute('d', describeArc(x, y, 100, 90 + _n1Angle, 90 + _n1Trend))
        }
        cmdactDiffCmd.setAttribute('transform', 'rotate(' + _n1Trend + ' ' + x + ' ' + y + ')')
        cmdactDiffActual.setAttribute('transform', 'rotate(' + _n1Angle + ' ' + x + ' ' + y + ')')
    }

    // reverse
    rev.style.display = (engRev || 0) == 0 ? 'none' : 'block'
    rev.style.fill = engRev == 1 ? 'orange' : '#00ff00'
    // hide N1 trend in reverse
    cmdactDiffGroup.style.display = (engRev || 0) == 0 ? 'block' : 'none'

    // tai
    tai.style.display = antiIce == 1 ? 'block' : 'none'

    // заданая n1 (отображение и угол)
    if (Math.abs(n1Calculated) > 0) {
        var _setAngle = 210 * Math.abs(n1Calculated) / 104 // max
        n1set.setAttribute('transform', 'rotate(' + _setAngle + ' ' + x + ' ' + y + ')')
        n1set.style.display = 'block'
        n1calc.style.display = engRev > 0 ? 'none' : 'block'
        if (n1Calculated > 0) {
            n1calc.textContent = parseFloat(n1Calculated || 0).toFixed(1)
        } else {
            n1calc.textContent = '---.-'
        }
    }

    // overpeed
    if (n1DataValue >= 104) { // red
        numericValue.style.fill = 'red'
        numericValueBox.style.stroke = 'red'
        pointerFilledBg.style.fill = '#900'
        pointer.style.stroke = 'red'
        staticArc.style.stroke = 'red'
    } else {
        numericValue.style.fill = 'white'
        numericValueBox.style.stroke = 'white'
        pointerFilledBg.style.fill = '#808080'
        pointer.style.stroke = 'white'
        staticArc.style.stroke = 'white'
    }
}

function engegt(egtDataValue, x, y, staticArc, pointerFilledBg, pointer, numericValue, numericValueBox) {
    // egt label
    if (egtDataValue == '') egtDataValue = 0
    // уменьшаю значение EGT, чтобы на взлете не лезло в красную зону, а то очень нереалистично
    // при этом на низких значениях оставляю чистое значение из датарефа, чтобы температура на земле была похожа
    // и делаю относительно плавный переход между значениям
    // if (egtDataValue >= 400 ) {
    //     egtDataValue = 0.8765 * egtDataValue - 40
    // } else if (egtDataValue >= 50) {
    //     egtDataValue = 0.74457 * egtDataValue + 12.77
    // }
    
    if (egtDataValue >= 1000) {
        numericValue.textContent = parseFloat(egtDataValue - 1000).toFixed()
    } else if (egtDataValue > 0) {
        numericValue.textContent = parseFloat(egtDataValue).toFixed()
    } else {
        numericValue.textContent = ''
    }

    // egt pointer
    var _egtAngle = 210 * egtDataValue / 950 // max
    if (_egtAngle > 210) _egtAngle = 210
    //staticArc.setAttribute('d', describeArc(x, y, 90, 90, 300)) // hardcoded in svg
    pointerFilledBg.setAttribute('d', describeArc(x, y, 90, 90, 90 + _egtAngle) + ' L ' + x + ',' + y + ' Z')
    pointer.setAttribute('transform', 'rotate(' + _egtAngle + ' ' + x + ' ' + y + ')')

    // overheat
    if (egtDataValue >= 950) { // red
        numericValue.style.fill = 'red'
        numericValueBox.style.stroke = 'red'
        pointerFilledBg.style.fill = '#900'
        pointer.style.stroke = 'red'
        staticArc.style.stroke = 'red'

    } else if (egtDataValue >= 925) { // orange
        numericValue.style.fill = 'orange'
        numericValueBox.style.stroke = 'orange'
        pointerFilledBg.style.fill = '#a36e04'
        pointer.style.stroke = 'orange'
        staticArc.style.stroke = 'orange'

    } else {
        numericValue.style.fill = 'white'
        numericValueBox.style.stroke = 'white'
        pointerFilledBg.style.fill = '#808080'
        pointer.style.stroke = 'white'
        staticArc.style.stroke = 'white'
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

// var n1trendTbl = [
//     { Key: 0.000, Value: 19.7 },
//     { Key: 0.126, Value: 31.6 },
//     { Key: 0.220, Value: 40.0 },
//     { Key: 0.314, Value: 48.1 },
//     { Key: 0.408, Value: 56.0 },
//     { Key: 0.502, Value: 63.9 },
//     { Key: 0.596, Value: 71.6 },
//     { Key: 0.677, Value: 78.3 },
//     { Key: 0.758, Value: 85.0 },
//     { Key: 0.838, Value: 91.7 },
//     { Key: 0.919, Value: 98.4 },
//     { Key: 1.000, Value: 105.1},
// ]

// function Interpolator_1(a, b, t) {
//     return (1 - t) * a + t * b;
// }

// function Interpolator_1d(tbl, x) {
//     var amount = tbl.length;
//     if (x <= tbl[0].Key) return tbl[0].Value;
//     if (x >= tbl[amount - 1].Key) return tbl[amount - 1].Value;
//     for (var i = 0; i < amount; i++)
//     {
//         if (x >= tbl[i].Key && x < tbl[i + 1].Key)
//         {
//             var ratio = (x - tbl[i].Key) / (tbl[i + 1].Key - tbl[i].Key);
//             return Interpolator_1(tbl[i].Value, tbl[i + 1].Value, ratio);
//         }
//     }
//     return 0;
// }