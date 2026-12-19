// svg elements
var svg
var otyA, otyB, pressA, pressB
var brakeLL, brakeLR, brakeRL, brakeRR
var ailL, fltSplrL, elevL, rudder, elevR, fltSplrR, ailR
var serviceMode, servRudder, servElevator, servElevatorDeg, servAilerone, servTillerCPT, servTillerFO, servBrkCptL, servBrkCptR, servBrkFoL, servBrkFoR, servStabTrim, servNoseWheel

document.getElementById('sys').addEventListener("load", function () {
    svg = document.getElementById('sys').contentDocument

    otyA = svg.getElementById('otyA')
    otyB = svg.getElementById('otyB')
    pressA = svg.getElementById('pressA')
    pressB = svg.getElementById('pressB')

    brakeLL = svg.getElementById('brakeLL')
    brakeLR = svg.getElementById('brakeLR')
    brakeRL = svg.getElementById('brakeRL')
    brakeRR = svg.getElementById('brakeRR')

    ailL = svg.getElementById('ailL')
    fltSplrL = svg.getElementById('fltSplrL')
    elevL = svg.getElementById('elevL')
    rudder = svg.getElementById('rudder')
    elevR = svg.getElementById('elevR')
    fltSplrR = svg.getElementById('fltSplrR')
    ailR = svg.getElementById('ailR')

    serviceMode = svg.getElementById('serviceMode')
    servRudder = svg.getElementById('servRudder')
    servElevator = svg.getElementById('servElevator')
    servElevatorDeg = svg.getElementById('servElevatorDeg')
    servAilerone = svg.getElementById('servAilerone')
    servTillerCPT = svg.getElementById('servTillerCPT')
    servTillerFO = svg.getElementById('servTillerFO')
    servBrkCptL = svg.getElementById('servBrkCptL')
    servBrkCptR = svg.getElementById('servBrkCptR')
    servBrkFoL = svg.getElementById('servBrkFoL')
    servBrkFoR = svg.getElementById('servBrkFoR')
    servStabTrim = svg.getElementById('servStabTrim')
    servNoseWheel = svg.getElementById('servNoseWheel')
})

// main
module.exports = function (p) {
    if (!svg) return

    otyA.textContent = (parseFloat(p.dataHydQuantityA || 0) * 100).toFixed()
    otyB.textContent = (parseFloat(p.dataHydQuantityB || 0) * 100).toFixed()

    pressA.textContent = parseFloat(p.dataHydPressA || 0).toFixed()
    pressB.textContent = parseFloat(p.dataHydPressB || 0).toFixed()

    vert(elevL, -p.gcSysFlightControlElevator)
    vert(elevR, -p.gcSysFlightControlElevator)

    vert(ailL, p.dataFlightControlfAileron)
    vert(ailR, -p.dataFlightControlfAileron)

    horz(rudder, p.dataFlightControlRudder)

    splr(fltSplrL, p.dataDefsSplrL)
    splr(fltSplrR, p.dataDefsSplrR)

    digs(brakeLL, p.dataBrakesLeft)
    digs(brakeLR, p.dataBrakesLeft)
    digs(brakeRL, p.dataBrakesRight)
    digs(brakeRR, p.dataBrakesRight)

    if (p.mainpanelDisengageBtn == 1) {
        serviceMode.style.display = 'block'
    } else {
        serviceMode.style.display = 'none'
    }

    servRudder.textContent = (parseFloat(p.yokesRudderHwPos || 0) * 1000).toFixed()
    servElevator.textContent = (parseFloat(p.yokesElevatorHwPos || 0) * 1000).toFixed()
    servAilerone.textContent = (parseFloat(p.yokesAileronHwPos || 0) * 1000).toFixed()
    servBrkCptL.textContent = (parseFloat(p.brakesCaptLeftHwPress || 0) * 1000).toFixed()
    servBrkCptR.textContent = (parseFloat(p.brakesCaptRightHwPress || 0) * 1000).toFixed()
    servBrkFoL.textContent = (parseFloat(p.brakesFOLeftHwPress || 0) * 1000).toFixed()
    servBrkFoR.textContent = (parseFloat(p.brakesFORightHwPress || 0) * 1000).toFixed()
    servTillerCPT.textContent = (parseFloat(p.yokesTillerCapitanHwPos || 0) * 1000).toFixed()
    servTillerFO.textContent = (parseFloat(p.yokesTillerFOHwPos || 0) * 1000).toFixed()
    servStabTrim.textContent = (parseFloat(p.dataElevatorTrim) * 8.55 + 8.35).toFixed(2)
    servNoseWheel.textContent = (parseFloat(p.datarefNoseWheelSteering || 0) * 78).toFixed(1) + '°'
    if (p.dataFlightControlElevator < 0) {
        servElevatorDeg.textContent = (parseFloat(p.dataFlightControlElevator || 0) * 22.2).toFixed(1) + '°'
    } else {
        servElevatorDeg.textContent = (parseFloat(p.dataFlightControlElevator || 0) * 19.2).toFixed(1) + '°'
    }
}

function vert(elem, v) {
    v = parseFloat(v || 0)
    if (v > 1) v = 1
    if (v < -1) v = -1
    v = v * 99
    attrt(elem, 'translate(0 ' + v.toFixed() + ')')
}

function horz(elem, v) {
    v = parseFloat(v || 0)
    if (v > 1) v = 1
    if (v < -1) v = -1
    v = v * 100
    attrt(elem, 'translate(' + v.toFixed() + ' 0)')
}

function digs(elem, v) {
    v = parseFloat(v || 0)
    if (v > 1) v = 1
    if (v < 0) v = 0
    v = v * 3
    elem.textContent = v.toFixed(1)
}

function splr(elem, v) {
    v = parseFloat(v || 0) / 33
    if (v > 1) v = 1
    if (v < 0) v = 0
    v = v * -99
    attrt(elem, 'translate(0 ' + v.toFixed() + ')')
}

function attrt(elem, val) {
    if (elem['_prev_transform'] != val) {
        elem.setAttribute('transform', val)
        elem['_prev_transform'] = val
    }
}