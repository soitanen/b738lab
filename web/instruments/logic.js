// СГЕНЕРИРОВАНО tools/build_instruments.py из web/instruments/src/*.js — не править вручную.
// Приборы Boeing 737-800: SVG пользователя (cptinbd.zip) + его же логика; обёрнуто в IIFE.
window.B738Logic = window.B738Logic || {};

// ---------------- pfd ----------------
window.B738Logic.pfd = (function () {
  var module = { exports: {} };
  var exports = module.exports;
// svg elements
var svg, horizon, horizonLine, ladder, bankPointer, bankPointerTriangle, slipSkid, ias1, ias2, ias3, iasClipBorder, spdTape, spdTrend, spdTrendArr, spdTrendLine
var alt1, alt2, alt3, alt45, altTape, altTape2, altTapeHi, altTapeLo, altTapeBorder, altMinus, alt1000, altClipBorder
var noVspd, maxManeuverSpdInd, minManeuverSpdInd, maxSpdInd, minSpdInd, cmdSpeed, cmdSpd, machOrGs, machOrGsLabel, machOrGsText, machOrGsBox
var pullUp, platformNotUp
var cmdAltMGroup, cmdAltBox, cmdAltHi, cmdAltLo, cmdAltM, selAltPtr, touchdown
var altMGroup, altM, altMOuter
var fdHorz, fdVert, markerBeacon, markerBeaconCircle, markerBeaconText, fpv, radioAltBox, radioAltBoxWhite, radioAltText, risingRwy, risingRwyPtr, risingRwyGroup
var gsGroup, gsPtr, locGroup, locPtr, yellowWings, locCircles, locSquares
var atModeChange, atMode, rollModeChange, rollMode, rollArmMode, pitchModeChange, pitchMode, pitchArmMode, ilsBox, ilsId, ilsCourse, dmeDist
var afdsModeChange, afdsMode, afdsModeSingleChChange, afdsModeSingleCh
var afdsModeCwsRChange, afdsModeCwsR, afdsModeCwsPChange, afdsModeCwsP
var vsiNeedle, vsPointer, vertSpdUp, vertSpdDn
var alphaAngle, alphaAngleVal, alphaAngleMax
var compass, compassN, cmdHdg, selHdgText, trkLine
var mins, baro
var spdV1, spdVR, spdV2, spdRef, spdRef20, spdFlapsUP, spdFlaps1, spdFlaps2, spdFlaps5, spdFlaps10, spdFlaps15, spdFlaps25

// consts
const horizonH = 3744
// center of 1000x1000 pfd horizon 
const horizonCenterX = 435
const horizonCenterY = 480

// common vars
var gcPfdIndAlt, mainpanelFdSw, mainpanelEfisBaroSel, gcPfdMtrsActive, gcPfdFpvActive, gcPfdCustBaroIn, gcPfdStdBaro, gcPfdAfdsMode, mainpanelCourseOled
var gcNdNavId, gcNdNavDme, pedestalNavActiveOled
var dataNavType, dataNavLoc, dataNavGs
var machGs, locExpanded

// prev vars
var prevAtMode = {}, prevRollMode = {}, prevPitchMode = {}
var prevAfdsMode = {}, prevCwsRActive = {}, prevCwsPActive = {}
var prevMins = {}
var prevmachGsMode = {}
var prevRAshow = {}


document.getElementById('pfd').addEventListener("load", function () {
    svg = document.getElementById('pfd').contentDocument
    horizon = svg.getElementById('horizon')
    horizonLine = svg.getElementById('horizonLine')
    ladder = svg.getElementById('ladder')
    bankPointer = svg.getElementById('bankPointer')
    bankPointerTriangle = svg.getElementById('bankPointerTriangle')
    slipSkid = svg.getElementById('slipSkid')
    ias1 = svg.getElementById('ias1')
    ias2 = svg.getElementById('ias2')
    ias3 = svg.getElementById('ias3')
    iasClipBorder = svg.getElementById('iasClipBorder')
    spdTape = svg.getElementById('spdTape')
    spdTrend = svg.getElementById('spdTrend')
    spdTrendArr = svg.getElementById('spdTrendArr')
    spdTrendLine = svg.getElementById('spdTrendLine')
    alt1 = svg.getElementById('alt1')
    alt2 = svg.getElementById('alt2')
    alt3 = svg.getElementById('alt3')
    alt45 = svg.getElementById('alt45')
    altMinus = svg.getElementById('altMinus')
    alt1000 = svg.getElementById('alt1000')
    altClipBorder = svg.getElementById('altClipBorder')
    altTape = svg.getElementById('altTape')
    altTape2 = svg.getElementById('altTape2')
    altTapeHi = [
        svg.getElementById('altTapeHi0'),
        svg.getElementById('altTapeHi1'),
        svg.getElementById('altTapeHi2'),
        svg.getElementById('altTapeHi3'),
        svg.getElementById('altTapeHi4'),
        svg.getElementById('altTapeHi5')
    ]
    altTapeLo = [
        svg.getElementById('altTapeLo0'),
        svg.getElementById('altTapeLo1'),
        svg.getElementById('altTapeLo2'),
        svg.getElementById('altTapeLo3'),
        svg.getElementById('altTapeLo4'),
        svg.getElementById('altTapeLo5')
    ]
    altTapeBorder = [
        svg.getElementById('altTapeBorder0'),
        svg.getElementById('altTapeBorder1'),
        svg.getElementById('altTapeBorder2'),
        svg.getElementById('altTapeBorder3'),
        svg.getElementById('altTapeBorder4'),
        svg.getElementById('altTapeBorder5')
    ]
    noVspd = svg.getElementById('noVspd')
    maxManeuverSpdInd = svg.getElementById('maxManeuverSpdInd')
    minManeuverSpdInd = svg.getElementById('minManeuverSpdInd')
    maxSpdInd = svg.getElementById('maxSpdInd')
    minSpdInd = svg.getElementById('minSpdInd')
    cmdSpeed = svg.getElementById('cmdSpeed')
    cmdSpd = svg.getElementById('cmdSpd')
    machOrGs = svg.getElementById('machOrGs')
    machOrGsLabel = svg.getElementById('machOrGsLabel')
    machOrGsText = svg.getElementById('machOrGsText')
    machOrGsBox = svg.getElementById('machOrGsBox')
    pullUp = svg.getElementById('pullUp')
    platformNotUp = svg.getElementById('platformNotUp')

    cmdAltMGroup = svg.getElementById('cmdAltMGroup')
    cmdAltBox = svg.getElementById('cmdAltBox')
    cmdAltHi = svg.getElementById('cmdAltHi')
    cmdAltLo = svg.getElementById('cmdAltLo')
    cmdAltM = svg.getElementById('cmdAltM')

    selAltPtr = svg.getElementById('selAltPtr')
    touchdown = svg.getElementById('touchdown')

    altMGroup = svg.getElementById('altMGroup')
    altM = svg.getElementById('altM')
    altMOuter = svg.getElementById('altMOuter')

    fdHorz = svg.getElementById('fdHorz')
    fdVert = svg.getElementById('fdVert')
    markerBeacon = svg.getElementById('markerBeacon')
    markerBeaconCircle = svg.getElementById('markerBeaconCircle')
    markerBeaconText = svg.getElementById('markerBeaconText')
    fpv = svg.getElementById('fpv')
    radioAltBox = svg.getElementById('radioAltBox')
    radioAltBoxWhite = svg.getElementById('radioAltBoxWhite')
    radioAltText = svg.getElementById('radioAltText')
    risingRwy = svg.getElementById('risingRwy')
    risingRwyPtr = svg.getElementById('risingRwyPtr')
    risingRwyGroup = svg.getElementById('risingRwyGroup')
    gsGroup = svg.getElementById('gsGroup')
    gsPtr = svg.getElementById('gsPtr')
    locGroup = svg.getElementById('locGroup')
    locPtr = svg.getElementById('locPtr')
    locCircles = svg.getElementById('locCircles')
    locSquares = svg.getElementById('locSquares')
    yellowWings = svg.getElementById('yellowWings')

    atModeChange = svg.getElementById('atModeChange')
    atMode = svg.getElementById('atMode')
    rollModeChange = svg.getElementById('rollModeChange')
    rollMode = svg.getElementById('rollMode')
    rollArmMode = svg.getElementById('rollArmMode')
    pitchModeChange = svg.getElementById('pitchModeChange')
    pitchMode = svg.getElementById('pitchMode')
    pitchArmMode = svg.getElementById('pitchArmMode')

    ilsId = svg.getElementById('ilsId')
    ilsCourse = svg.getElementById('ilsCourse')
    dmeDist = svg.getElementById('dmeDist')
    ilsBox = svg.getElementById('ilsBox')
    afdsModeChange = svg.getElementById('afdsModeChange')
    afdsMode = svg.getElementById('afdsMode')
    afdsModeSingleChChange = svg.getElementById('afdsModeSingleChChange')
    afdsModeSingleCh = svg.getElementById('afdsModeSingleCh')

    afdsModeCwsRChange = svg.getElementById('afdsModeCwsRChange')
    afdsModeCwsR = svg.getElementById('afdsModeCwsR')
    afdsModeCwsPChange = svg.getElementById('afdsModeCwsPChange')
    afdsModeCwsP = svg.getElementById('afdsModeCwsP')

    vsiNeedle = svg.getElementById('vsiNeedle')
    vsPointer = svg.getElementById('vsPointer')
    vertSpdUp = svg.getElementById('vertSpdUp')
    vertSpdDn = svg.getElementById('vertSpdDn')

    alphaAngle = svg.getElementById('alphaAngle')
    alphaAngleVal = svg.getElementById('alphaAngleVal')
    alphaAngleMax = svg.getElementById('alphaAngleMax')

    compass = svg.getElementById('compass')
    compassN = [
        svg.getElementById('compass0'),
        svg.getElementById('compass1'),
        svg.getElementById('compass2'),
        svg.getElementById('compass3'),
        svg.getElementById('compass4'),
        svg.getElementById('compass5'),
        svg.getElementById('compass6'),
        svg.getElementById('compass7'),
        svg.getElementById('compass8'),
        svg.getElementById('compass9'),
        svg.getElementById('compass10')
    ]
    cmdHdg = svg.getElementById('cmdHdg')
    selHdgText = svg.getElementById('selHdgText')
    trkLine = svg.getElementById('trkLine')

    mins = {
        numeric: svg.getElementById('mins'),
        unit: svg.getElementById('minsUnit'),
        minimums: {
            group: svg.getElementById('minimums'),
            arr: svg.getElementById('minimumsArr'),
            line: svg.getElementById('minimumsLine')
        }
    }

    baro = {
        rect: svg.getElementById('baroRect'),

        numeric: svg.getElementById('baro'),
        unit: svg.getElementById('baroUnit'),
        qnhqfe: svg.getElementById('baroQ'),
        qnhqfeRect: svg.getElementById('baroQRect'),

        std: svg.getElementById('baroStd'),
        stdRect: svg.getElementById('baroStdRect'),

        under: {
            numeric: svg.getElementById('baroUnderStd'),
            unit: svg.getElementById('baroUnderStdUnit'),
            qnhqfe: svg.getElementById('baroUnderStdQ'),
            qnhqfeRect: svg.getElementById('baroUnderStdQRect')
        }
    }

    spdV1 = svg.getElementById('spdV1')
    spdVR = svg.getElementById('spdVR')
    spdV2 = svg.getElementById('spdV2')
    spdRef = svg.getElementById('spdRef')
    spdRef20 = svg.getElementById('spdRef20')
    spdFlapsUP = svg.getElementById('spdFlapsUP')
    spdFlaps1 = svg.getElementById('spdFlaps1')
    spdFlaps2 = svg.getElementById('spdFlaps2')
    spdFlaps5 = svg.getElementById('spdFlaps5')
    spdFlaps10 = svg.getElementById('spdFlaps10')
    spdFlaps15 = svg.getElementById('spdFlaps15')
    spdFlaps25 = svg.getElementById('spdFlaps25')
})

// main
module.exports = function (p, isCpt) {
    if (!svg) return

    if (isCpt) {
        // capitan elements
        gcPfdIndAlt = p.gcPfdCaptIndAlt
        mainpanelFdSw = p.gcPfdCaptFd
        mainpanelEfisBaroSel = p.mainpanelLEfisBaroSel
        gcPfdMtrsActive = p.gcPfdCaptMtrsActive
        gcPfdStdBaro = p.gcPfdCaptStdBaro
        gcPfdCustBaroIn = p.gcPfdCaptCustBaroIn
        dataNavType = p.dataNav1Type
        dataNavLoc = p.dataNav1Loc
        dataNavGs = p.dataNav1Gs
        gcPfdAfdsMode = p.gcPfdCaptAfdsMode
        mainpanelCourseOled = p.mainpanelLCourseOled
        gcNdNavId = p.gcNdCaptNavId
        gcNdNavDme = p.gcNdCaptNavDme
        pedestalNavActiveOled = p.pedestalNav1ActiveOled
        gcPfdFpvActive = p.gcPfdCaptFpvActive

        updateMins(p.gcPfdCaptIndAlt, p.gcPfdCaptMinsBaro, p.gcPfdCaptMinsRadio, p.mainpanelLEfisMinsSel, p.gcPfdCaptMinsState)
        updateRadioAltitude(p.dataRadioAltitude, p.dataPitchDeg, p.gcPfdCaptMinsRadio, p.mainpanelLEfisMinsSel, p.gcPfdCaptMinsState)

    } else {
        // f/o elements
        gcPfdIndAlt = p.gcPfdFoIndAlt
        mainpanelFdSw = p.gcPfdFoFd
        mainpanelEfisBaroSel = p.mainpanelREfisBaroSel
        gcPfdMtrsActive = p.gcPfdFoMtrsActive
        gcPfdStdBaro = p.gcPfdFoStdBaro
        gcPfdCustBaroIn = p.gcPfdFoCustBaroIn
        dataNavType = p.dataNav2Type
        dataNavLoc = p.dataNav2Loc
        dataNavGs = p.dataNav2Gs
        gcPfdAfdsMode = p.gcPfdFoAfdsMode
        mainpanelCourseOled = p.mainpanelRCourseOled
        gcNdNavId = p.gcNdFoNavId
        gcNdNavDme = p.gcNdFoNavDme
        pedestalNavActiveOled = p.pedestalNav2ActiveOled
        gcPfdFpvActive = p.gcPfdFoFpvActive

        updateMins(p.gcPfdFoIndAlt, p.gcPfdFoMinsBaro, p.gcPfdFoMinsRadio, p.mainpanelREfisMinsSel, p.gcPfdFoMinsState)
        updateRadioAltitude(p.dataRadioAltitude, p.dataPitchDeg, p.gcPfdFoMinsRadio, p.mainpanelREfisMinsSel, p.gcPfdFoMinsState)
        platformNotUp.style.display = p.gcPfdPlatformNotUp == 1 ? 'block' : 'none'
    }

    updateBaro(gcPfdStdBaro, gcPfdCustBaroIn, mainpanelEfisBaroSel)
    updateLoc(dataNavType, dataNavLoc, mainpanelCourseOled, p.dataMagTrack, p.gcPfdRollMode, p.dataVTrueKtgs, p.dataRadioAltitude)
    updateGs(dataNavType, dataNavGs, mainpanelCourseOled, p.dataMagHeading)

    // every single property of pfd
    updateHorizon(p.dataRollDeg, p.dataPitchDeg)
    updateBankPointer(p.dataRollDeg, p.dataGloadSideCockpit)
    updateFDs(mainpanelFdSw, p.dataRollDeg - p.gcPfdFdRoll, p.dataPitchDeg - p.gcPfdFdPitch)
    updateAirSpeed(p.dataVIndKias, p.gcPfdSpeedAlertSysMode)
    updateSpdTrend(p.gcPfdIasSpeedTrendVector)
    updateMachOrGs(p.dataVTrueKtgs, p.dataVIndMias)
    updateMcpAirSpeed(Math.max(45, p.dataVIndKias) - p.mainpanelCmdIasK)
    cmdSpeed.textContent = p.gcPfdCmdIas
    updateAltitude(gcPfdIndAlt)
    updateTouchdown(gcPfdIndAlt, p.gcPfdTouchdownAlt)
    updateMcpAltitude(gcPfdIndAlt - p.mainpanelAltitudeOled)
    updateMcpCmdAltitude(p.mainpanelAltitudeOled, gcPfdMtrsActive, p.gcPfdAltDevAlertSysMode)
    altMOuter.style.display = gcPfdMtrsActive == 1 ? 'block' : 'none'
    altMGroup.style.display = gcPfdMtrsActive == 1 ? 'block' : 'none'
    altM.textContent = ((gcPfdIndAlt * 0.3048) || 0).toFixed()

    updateVerticalSpeed(p.dataVerticalSpeedIndicated)
    updateMcpVerticalSpeed(p.mainpanelVertSpeedOled)
    updateAlphaAngle((p.dataVTrueKtgs || 0) < 80 ? 0 : p.dataAlphaDeg, p.gcPfdAlphaAngleMax)
    updatePfdPitchLimit(p.gcPfdPitchLimit)
    updateHeading(p.dataMagHeading)
    updateTrack(p.dataMagHeading, p.dataMagTrack)
    updateMcpSelectedHeading(p.dataMagHeading, p.mainpanelHeadingOled)
    updateFma(p.gcPfdAtMode, p.gcPfdRollMode, p.gcPfdRollArmMode, p.gcPfdPitchMode, p.gcPfdPitchArmMode)
    updateAfdsMode(gcPfdAfdsMode, p.gcPfdCwsRActive, p.gcPfdCwsPActive)

    pullUp.style.display = p.gcPfdPullUp == 1 ? 'block' : 'none'

    noVspd.style.display = (p.dataOnGround == 1 && (p.dataVTrueKtgs || 0) < 50 && (parseFloat(p.gcTakeoffV1 || 0) < 80 || parseFloat(p.gcTakeoffVR || 0) < 80)) ? 'block' : 'none'

    updateIlsDme(pedestalNavActiveOled, gcNdNavId, mainpanelCourseOled, gcNdNavDme, p.gcPfdIlsDisagree)

    updateSpdMark(spdV1, p.dataVIndKias, p.gcTakeoffV1)
    updateSpdMark(spdVR, p.dataVIndKias, p.gcTakeoffVR)
    updateSpdMark(spdV2, p.dataVIndKias, p.gcTakeoffV2, 15)
    updateSpdMark(spdRef, p.dataVIndKias, p.gcSpdRef)
    updateSpdMark(spdRef20, p.dataVIndKias, p.gcSpdRef, 20)
    updateSpdMark(spdFlapsUP, p.dataVIndKias, p.gcSpdFlapsUP)
    updateSpdMark(spdFlaps1, p.dataVIndKias, p.gcSpdFlaps1)
    updateSpdMark(spdFlaps2, p.dataVIndKias, p.gcSpdFlaps2)
    updateSpdMark(spdFlaps5, p.dataVIndKias, p.gcSpdFlaps5)
    updateSpdMark(spdFlaps10, p.dataVIndKias, p.gcSpdFlaps10)
    updateSpdMark(spdFlaps15, p.dataVIndKias, p.gcSpdFlaps15)
    updateSpdMark(spdFlaps25, p.dataVIndKias, p.gcSpdFlaps25)

    updateSpdMinMaxMark(maxSpdInd, p.dataVIndKias, p.gcPfdMaxSpdInd)
    updateSpdMinMaxMark(minSpdInd, p.dataVIndKias, p.gcPfdMinSpdInd)
    updateSpdMinMaxMark(maxManeuverSpdInd, p.dataVIndKias, p.gcPfdMaxManeuverSpdInd)
    updateSpdMinMaxMark(minManeuverSpdInd, p.dataVIndKias, p.gcPfdMinManeuverSpdInd)

    updateFpv(gcPfdFpvActive, p.dataPitchDeg, p.dataRollDeg, p.dataVPathDeg, p.dataMagHeading, p.dataMagTrack)
    updateMarkerBeacon(p.dataOuterMarker, p.dataMiddleMarker, p.dataInnerMarker)
}

// horizon
function updateHorizon(r, h) {
    r = r || 0
    h = h || 0

    hi = h
    if (h > 18 && h < 85) hi = 18
    if (h < -18 && h > -85) hi = -18

    attrt(horizon,
        'rotate(' + s1(-r) + ' ' + horizonCenterX + ' ' + horizonCenterY + ') ' +
        'translate(0 ' + s1(hi / 360 * horizonH) + ')')

    attrt(ladder,
        'rotate(' + s1(-r) + ' ' + horizonCenterX + ' ' + horizonCenterY + ') ' +
        'translate(0 ' + s1(h / 360 * horizonH) + ')')

    attrt(horizonLine,
        'rotate(' + s1(-r) + ' ' + horizonCenterX + ' ' + horizonCenterY + ') ' +
        'translate(0 ' + s1(h / 360 * horizonH) + ')')

    attrt(bankPointer,
        'rotate(' + s1(-r) + ' ' + horizonCenterX + ' ' + horizonCenterY + ')')
}

function updateBankPointer(r, gside) {
    r = parseFloat(r || 0)
    gside = parseFloat(gside || 0)

    if (gside > 0.1) gside = 0.1
    if (gside < -0.1) gside = -0.1
    attrt(slipSkid, 'translate(' + s0(-400 * gside) + ' 0)')

    if (Math.abs(r) < 35) {
        bankPointerTriangle.style.stroke = 'white'
        bankPointerTriangle.style.fill = 'none'
        slipSkid.style.stroke = 'white'
        if (Math.abs(gside) >= 0.1) {
            slipSkid.style.fill = 'white'
        } else {
            slipSkid.style.fill = 'none'
        }
    } else {
        bankPointerTriangle.style.stroke = '#ffbf00'
        bankPointerTriangle.style.fill = '#ffbf00'
        slipSkid.style.stroke = '#ffbf00'
        if (Math.abs(gside) >= 0.1) {
            slipSkid.style.fill = '#ffbf00'
        } else {
            slipSkid.style.fill = 'none'
        }
    }
}

// flight directors
function updateFDs(show, roll, pitch) {
    // 0 - off, 1 - both, 2 - pitch only, 3 - roll only
    show = parseInt(show)
    if (show == 1 || show == 2) {
        var p = pitch / 360 * horizonH
        if (p > 150) p = 150
        if (p < -150) p = -150
        attrt(fdHorz, 'translate(0 ' + s0(p) + ')')
        fdHorz.style.display = 'block'
    } else {
        fdHorz.style.display = 'none'
    }
    if (show == 1 || show == 3) {
        const rollFdRange = 60 // degrees from left to right for roll director
        var r = -roll * 300 / rollFdRange
        if (r > 150) r = 150
        if (r < -150) r = -150
        attrt(fdVert, 'translate(' + s0(r) + ' 0)')
        fdVert.style.display = 'block'
    } else {
        fdVert.style.display = 'none'
    }
}

// localizer
// type = 4 or 10 for LOC
function updateLoc(type, loc, course, trk, rollMode, groundSpeed, radioAltitude) {
    type = parseInt(type || 0)
    loc = parseFloat(loc || 0)

    if (type == 4 || type == 5 || type == 10) {
        locPtr.style.display = 'block'

        course = _180(parseInt(course || 0))
        
        trk = _180(Math.round(parseFloat(trk || 0)))

        groundSpeed = parseFloat(groundSpeed || 0)
        radioAltitude = parseFloat(radioAltitude || 0)

        if (rollMode == 'VOR/LOC' && Math.abs(_180(course - trk)) < 5 && Math.abs(loc) <= 0.5) {
            locExpanded = true
        }
        if (rollMode != 'VOR/LOC' && (groundSpeed < 30 || radioAltitude > 200)) {
            locExpanded = false
        }

        if (Math.abs(loc) < 2.4) {
            locPtr.style.fill = 'fuchsia'
        } else {
            locPtr.style.fill = 'none'
        }
        if (locExpanded) {
            var _loc = loc
            if (loc > 0.5) _loc = 0.5
            if (loc < -0.5) _loc = -0.5
            attrt(locPtr, 'translate(' + s0(234 * _loc) + ' 0)')
            var rry = radioAltitude < 200 ? (200 - radioAltitude) * -0.98 : 0
            attrt(risingRwy, 'translate(' + s0(234 * _loc) + ' ' + s0(rry) + ')')
            attrt(risingRwyPtr, 'translate(' + s0(234 * _loc) + ' ' + s0(rry) + ')')
            locCircles.style.display = 'none'
            locSquares.style.display = 'block'
        } else {
            attrt(locPtr, 'translate(' + s0(70 * loc) + ' 0)')
            var rry = radioAltitude < 200 ? (200 - radioAltitude) * -0.98 : 0
            attrt(risingRwy, 'translate(' + s0(70 * loc) + ' ' + s0(rry) + ')')
            attrt(risingRwyPtr, 'translate(' + s0(70 * loc) + ' ' + s0(rry) + ')')
            locCircles.style.display = 'block'
            locSquares.style.display = 'none'
        }

        risingRwy.style.display = radioAltitude < 2500 ? 'block' : 'none'
        risingRwyPtr.style.display = radioAltitude < 2500 ? 'block' : 'none'
    } else {
        locPtr.style.display = 'none'
        locCircles.style.display = 'block'
        locSquares.style.display = 'none'

        risingRwy.style.display = 'none'
        risingRwyPtr.style.display = 'none'
    }
}

// gligeslope
// type = 6 or 10 for G/S
function updateGs(type, gs, course, hdg) {
    type = parseInt(type || 0)
    gs = parseFloat(gs || 0)

    if (type == 6 || type == 10) {
        course = _180(parseInt(course || 0))
        hdg = _180(Math.round(parseFloat(hdg || 0)))

        if (Math.abs(_180(course - hdg)) < 90) {
            gsPtr.style.display = 'block'

            if (Math.abs(gs) < 2.4) {
                gsPtr.style.fill = 'fuchsia'
            } else {
                gsPtr.style.fill = 'none'
            }
            attrt(gsPtr, 'translate(0 ' + s0(70 * gs) + ')')

        } else {
            gsPtr.style.display = 'none'
        }
    } else {
        gsPtr.style.display = 'none'
    }
}

// radio altimiter
function updateRadioAltitude(ra, pitchDeg, minsRadio, minsUnit, minsState) {
    var now = +new Date()

    ra = parseFloat(ra || 0)
    // make adjustment of RA value dependent on pitch angle to remove sharp jump of value from 0 to -4 on landing
    if (pitchDeg < 0)
        ra = ra - 4
    else if (pitchDeg < 2)
        ra = ra - 2
    if (ra > 2500) {
        radioAltBox.style.display = 'none'
    } else {
        radioAltBox.style.display = 'block'
        if (ra > 500)
            radioAltText.textContent = (Math.round(ra / 20) * 20).toFixed()
        else if (ra > 100)
            radioAltText.textContent = (Math.round(ra / 10) * 10).toFixed()
        else if (ra > -20)
            radioAltText.textContent = (Math.round(ra / 2) * 2).toFixed()
        else
            radioAltText.textContent = "-28" //-28 to explicitly show the bug, by the way, real value, can be shown on real 737 during problems with RA
    }

    //make RA value became amber, if minimums is RADIO and now ACF is lower
    if (ra < minsRadio && minsUnit != 1 && minsState == 1)
        radioAltText.style.fill = '#ffbf00'
    else
        radioAltText.style.fill = 'white'

    //make white box around RA first 10 sec after 2500 feet
    if (prevRAshow.val != radioAltBox.style.display) {
        prevRAshow.date = now
    } else if (radioAltBox.style.display == 'block' && now - prevRAshow.date < 10000) {
        radioAltBoxWhite.style.stroke = 'white'
        radioAltBoxWhite.style.strokeWidth = '3'
    } else {
        radioAltBoxWhite.style.stroke = 'black'
    }
    prevRAshow.val = radioAltBox.style.display
}

// air speed tape
function updateAirSpeed(v, mode) {
    v = v || 0
    if (v < 45) v = 45

    // lines-heights
    const ias1LH = 42
    const ias10LH = 68
    const spdTapeLH = 60

    var ias3Offset = (v % 10) * ias1LH
    attrt(ias3, 'translate(0 ' + s0(ias3Offset) + ')')

    var ias2Offset = (Math.floor(v / 10) % 10) * ias10LH
    if ((v % 10) > 9) {
        ias2Offset += (v % 1) * ias10LH
    }
    attrt(ias2, 'translate(0 ' + s0(ias2Offset) + ')')

    var ias1Offset = (Math.floor(v / 100) % 10) * ias10LH
    if ((v % 100) > 99) {
        ias1Offset += (v % 1) * ias10LH
    }
    attrt(ias1, 'translate(0 ' + s0(ias1Offset) + ')')

    var spdTapeOffset = (v / 10) * spdTapeLH
    attrt(spdTape, 'translate(0 ' + s0(spdTapeOffset) + ')')

    if (mode == 3) {
        iasClipBorder.style.stroke = (Date.now() % 600) > 300 ? '#ffbf00' : 'black'
    } else if (mode == 4) {
        iasClipBorder.style.stroke = '#ffbf00'
    } else {
        iasClipBorder.style.stroke = 'white'
    }
    iasClipBorder.style.strokeWidth = (mode == 3 || mode == 4) ? 6 : 3
}

function updateSpdTrend(v) {
    v = parseFloat(v || 0)
    if (v != 0) {
        if (v > 0) {
            attrt(spdTrendArr, 'translate(1 ' + s1(v * -6 + 8) + ')')
            attr(spdTrendLine, 'y2', s1(480 + v * -6 + 8))
        } else {
            attrt(spdTrendArr, 'rotate(180 120 480) translate(1 ' + s1(v * 6 + 8) + ')')
            attr(spdTrendLine, 'y2', s1(480 + v * -6 - 8))
        }
        spdTrend.style.display = 'block'
    } else {
        spdTrend.style.display = 'none'
    }
}

// mcp air speed
function updateMcpAirSpeed(v) {
    v = parseFloat(v || 0)
    var h = v * 6
    if (h > 360) h = 360
    if (h < -360) h = -360
    attrt(cmdSpd, 'translate(0 ' + s0(h) + ')')
}

// altitude
function updateAltitude(v) {
    v = v || 0

    // lines-heights
    const alt12LH = 68
    const alt3LH = 64
    const alt45LH = 36
    const altTapeLH = 90
    const altTapeLH2 = 180 * 5

    attrt(alt45, 'translate(0 ' + s0(((Math.abs(v) % 100) / 20) * alt45LH) + ')')

    var alt3Offset = (Math.floor(Math.abs(v) / 100) % 10) * alt3LH
    if ((v % 100) > 80) {
        alt3Offset += alt3LH * (v % 20) / 20
    }
    attrt(alt3, 'translate(0 ' + s0(alt3Offset) + ')')

    var alt2Offset = (Math.floor(Math.abs(v) / 1000) % 10) * alt12LH
    if ((v % 1000) > 980) {
        alt2Offset += alt12LH * (v % 20) / 20
    }
    attrt(alt2, 'translate(0 ' + s0(alt2Offset) + ')')

    var alt1Offset = (Math.floor(Math.abs(v) / 10000) % 10) * alt12LH
    if ((v % 10000) > 9980) {
        alt1Offset += alt12LH * (v % 20) / 20
    }
    attrt(alt1, 'translate(0 ' + s0(alt1Offset) + ')')

    attrt(altTape, 'translate(0 ' + s0((((altTapeLH * v / 100) % altTapeLH2) + altTapeLH2) % altTapeLH2) + ')')
    attrt(altTape2, 'translate(0 ' + s0((((altTapeLH * v / 100) % (altTapeLH2/5)) + altTapeLH2/5) % (altTapeLH2/5)) + ')')
    for (var i = 0; i < altTapeHi.length; i++) {
        var n = (Math.floor(v / 200) - (i - 3)) * 200
        var s = /*n >= 0 ? ("00000" + n).slice(-5) : */("     " + n).slice(-5)
        altTapeHi[i].textContent = s.substr(0, 2)
        altTapeLo[i].textContent = s.substr(2, 3)
        altTapeBorder[i].style.display = s.endsWith('000') || s == '    0' ? 'block' : 'none'
    }

    if (v < 0) {
        altMinus.style.display = ''
        alt1000.style.display = 'none'
        alt1.style.display = 'none'
    } else if (v < 9990) {
        altMinus.style.display = 'none'
        alt1000.style.display = ''
        alt1.style.display = 'none'
    } else {
        altMinus.style.display = 'none'
        alt1000.style.display = 'none'
        alt1.style.display = ''
    }
}

function updateTouchdown(indAlt, touchdownAlt) {
    if (touchdownAlt) {
        indAlt = parseFloat(indAlt || 0)
        touchdownAlt = parseFloat(touchdownAlt || 0)
        const y = -90 * (touchdownAlt - indAlt) / 100
        if (y < 1260) {
            attrt(touchdown, 'translate(0 ' + s0(y) + ')')
            touchdown.style.display = 'block'
            return
        }
    }
    touchdown.style.display = 'none'
}

// mcp selected altitude
function updateMcpAltitude(v) {
    v = parseFloat(v || 0)
    var h = v * .9
    if (h > 360) h = 360
    if (h < -360) h = -360
    attrt(selAltPtr, 'translate(0 ' + s0(h) + ')')
}

// mcp cmd altitude at top right
function updateMcpCmdAltitude(alt, mtrs, adasMode) {
    alt = parseInt(alt || 0)
    var s = ("     " + alt).slice(-5)
    cmdAltHi.textContent = s.substr(0, 2)
    cmdAltLo.textContent = s.substr(2, 3)
    cmdAltMGroup.style.display = mtrs == 1 ? 'block' : 'none'
    cmdAltM.textContent = ((alt * 0.3048) || 0).toFixed()
    // adasMode: 0 - none, 1 - both white, 2 - curr white, 3 - curr amber flashing
    cmdAltBox.style.display = adasMode == 1 ? 'block' : 'none'
    altClipBorder.style.strokeWidth = (adasMode == 1 || adasMode == 3) ? 6 : 3
    if (adasMode == 3) {
        altClipBorder.style.stroke = (Date.now() % 600) > 300 ? '#ffbf00' : 'black'
    } else {
        altClipBorder.style.stroke = 'white'
    }
}

// vertical speed
function updateVerticalSpeed(v) {
    v = parseFloat(v) || 0
    var vsi = _verticalSpeedCalc(v)

    vsiNeedle.setAttribute('y1', 480 - vsi)
    vsiNeedle.setAttribute('y2', 480 - vsi * 0.6)

    if (v >= 400) {
        vertSpdUp.textContent = (Math.round(v / 50) * 50).toFixed()
        vertSpdUp.style.display = 'block'
    } else {
        vertSpdUp.style.display = 'none'
    }
    if (v <= -400) {
        vertSpdDn.textContent = (Math.round(-v / 50) * 50).toFixed()
        vertSpdDn.style.display = 'block'
    } else {
        vertSpdDn.style.display = 'none'
    }
}

function _verticalSpeedCalc(v) {
    var vsi = 0
    if (Math.abs(v) <= 1000) {
        vsi = v / 10
    } else if (Math.abs(v) <= 2000) {
        if (v > 0) {
            vsi = 100 + (v - 1000) / 13.5
        } else {
            vsi = -100 + (v + 1000) / 13.5
        }
    } else if (Math.abs(v) <= 6000) {
        if (v > 0) {
            vsi = 174 + (v - 2000) / 74
        } else {
            vsi = -174 + (v + 2000) / 74
        }
    } else {
        vsi = v > 0 ? 228 : -228
    }
    return vsi
}

// mcp vertical speed
function updateMcpVerticalSpeed(v) {
    if (v) {
        v = parseFloat(v || 0)
        var vsi = _verticalSpeedCalc(v)
        attrt(vsPointer, 'translate(0 ' + s0(-vsi) + ')')
        vsPointer.style.display = 'block'
    } else {
        vsPointer.style.display = 'none'
    }
}

// angle of attack
function updateAlphaAngle(v, max) {
    v = v || 0
    max = max || 14

    // center of arc is x=630 y=150 angles from -54 to 189 degs radius=50 one point=9degs
    //svg.getElementById('aarc').setAttribute('d', describeArc(630, 150, 50, -54, 189))

    var r = v
    if (r > 21) r = 21
    if (r < -6) r = -6
    r = -r * 9 + 135
    attrt(alphaAngle, 'rotate(' + s1(r) + ' 630 150)')

    alphaAngleVal.textContent = ((v / 0.2).toFixed() * 0.2).toFixed(1)

    var m = max
    if (m > 21) m = 21
    if (m < -6) m = -6
    m = -m * 9 + 135
    attrt(alphaAngleMax, 'rotate(' + s0(m) + ' 630 150)')
}

function updatePfdPitchLimit(v) {
    const y = parseFloat(v || 0)
    if (v && y >= -20 && y <= 21) {
        attrt(yellowWings, 'translate(0 ' + s1(-horizonH / 360 * y) + ')')
        yellowWings.style.display = 'block'
    } else {
        yellowWings.style.display = 'none'
    }
}

// heading compass
function updateHeading(hdg) {
    hdg = parseFloat(hdg || 0) % 360
    if (hdg < 0) hdg += 360
    if (hdg >= 360) hdg -= 360
    for (var i = 0; i < compassN.length; i++) {
        compassN[i].textContent = ((Math.floor(hdg / 30) * 3 + i + 33) % 36).toFixed()
    }
    attrt(compass, 'rotate(' + s1(-(hdg % 30) * 110 / 70) + ' 435 1180)')
}

// track line on compass
function updateTrack(hdg, trk) {
    hdg = _180(parseFloat(hdg || 0))
    trk = _180(parseFloat(trk || 0))
    attrt(trkLine, 'rotate(' + s1(_180(trk - hdg) * 110 / 70) + ' 435 1180)')
}

// mcp selected heading (and text) on compass
function updateMcpSelectedHeading(hdg, mcpHdg) {
    selHdgText.textContent = parseFloat(mcpHdg || 0).toFixed()
    selHdgText.textContent = ('000' + selHdgText.textContent).substring(selHdgText.textContent.length)

    hdg = _180(parseFloat(hdg || 0))
    mcpHdg = _180(parseFloat(mcpHdg || 0))

    var v = _180(mcpHdg - hdg)
    if (v > 36) v = 36
    if (v < -36) v = -36

    attrt(cmdHdg, 'rotate(' + s1(v * 110 / 70) + ' 435 1180)')
}

// mins: baro/radio text and minimums arrow on altimiter
function updateMins(altitude, minsBaro, minsRadio, minsUnits, minsState) {
    minsBaro = parseFloat(minsBaro || 0)
    minsRadio = parseFloat(minsRadio || 0)
    // set minimums
    altitude = parseFloat(altitude || 0)
    var y = (altitude - minsBaro) * 0.9
    attrt(mins.minimums.group, 'translate(0 ' + s0(y) + ')')

    // update color for mins
    mins.unit.style.display = minsState > 0 ? 'block' : 'none'
    mins.unit.style.fill = minsState == 1 ? '#ffbf00' : 'lime'
    mins.numeric.style.display = minsState > 0 ? 'block' : 'none'
    mins.numeric.style.fill = minsState == 1 ? '#ffbf00' : 'lime'

    if (minsUnits == 1) {
        mins.unit.textContent = 'BARO'
        mins.numeric.textContent = minsBaro.toFixed()
        mins.minimums.line.style.display = 'block'
        // update color for minimums
        mins.minimums.group.style.display = minsState > 0 ? 'block' : 'none'
        mins.minimums.arr.style.stroke = minsState == 1 ? '#ffbf00' : 'lime'
        mins.minimums.line.style.stroke = minsState == 1 ? '#ffbf00' : 'lime'

    } else {
        mins.unit.textContent = 'RADIO'
        mins.numeric.textContent = minsRadio.toFixed()
        mins.minimums.line.style.display = 'none'
        // update color for minimums
        mins.minimums.group.style.display = 'block'
        mins.minimums.arr.style.stroke = 'lime'
    }

    var now = +new Date()
    if (prevMins.state != 1 && minsState == 1) {
        prevMins.start = now
    }
    if (minsState == 1 && now - prevMins.start < 3000) {
        if ((now - prevMins.start) % 500 > 250) {
            mins.unit.style.display = 'none'
            mins.numeric.style.display = 'none'
            mins.minimums.group.style.display = 'none'
        }
    }
    prevMins.state = minsState
}

// baro: pressure value including STD
// stdState:
//  0 - cust green,   1 - std green,   2 - std green + custom white
// 10 - cust yellow, 11 - std yellow, 12 - std yellow + custom white
// baroUnits:
// 0 - IN, 1 - HPA
function updateBaro(stdState, custBaroIn, baroUnits) {
    stdState = parseFloat(stdState || 0)
    custBaroIn = parseFloat(custBaroIn || 0)
    baroUnits = parseFloat(baroUnits || 0)

    baro.qnhqfe.style.display = 'none'
    baro.qnhqfeRect.style.display = 'none'
    baro.under.qnhqfe.style.display = 'none'
    baro.under.qnhqfeRect.style.display = 'none'

    baro.std.style.fill = stdState >= 10 ? '#ffbf00' : 'lime'
    baro.stdRect.style.stroke = stdState >= 10 ? '#ffbf00' : 'lime'

    baro.rect.style.display = stdState == 10 ? 'block' : 'none'
    baro.numeric.style.fill = stdState >= 10 ? '#ffbf00' : 'lime'
    baro.unit.style.fill = stdState >= 10 ? '#ffbf00' : 'lime'
    baro.numeric.textContent = baroUnits == 0 ? custBaroIn.toFixed(2) : (33.86 * custBaroIn).toFixed()
    baro.unit.textContent = baroUnits == 0 ? 'IN' : 'HPA'

    baro.under.numeric.textContent = baroUnits == 0 ? custBaroIn.toFixed(2) : (33.86 * custBaroIn).toFixed()
    baro.under.unit.textContent = baroUnits == 0 ? 'IN' : 'HPA'

    if ((stdState % 10) == 0) {
        baro.numeric.style.display = 'block'
        baro.unit.style.display = 'block'

        baro.std.style.display = 'none'
        baro.stdRect.style.display = 'none'

        baro.under.numeric.style.display = 'none'
        baro.under.unit.style.display = 'none'

    } else {
        baro.numeric.style.display = 'none'
        baro.unit.style.display = 'none'

        baro.std.style.display = 'block'
        baro.stdRect.style.display = 'block'

        if ((stdState % 10) == 2) {
            baro.under.numeric.style.display = 'block'
            baro.under.unit.style.display = 'block'

        } else {
            baro.under.numeric.style.display = 'none'
            baro.under.unit.style.display = 'none'
        }
    }
}

function updateFma(gcPfdAtMode, gcPfdRollMode, gcPfdRollArmMode, gcPfdPitchMode, gcPfdPitchArmMode) {
    var now = +new Date()

    if (prevAtMode.val != gcPfdAtMode) {
        prevAtMode.date = now
    } else if (gcPfdAtMode && now - prevAtMode.date < 10000) {
        atModeChange.style.display = 'block'
    } else {
        atModeChange.style.display = 'none'
    }
    atMode.style.fill = gcPfdAtMode == 'ARM' ? 'white' : 'lime'
    atModeChange.style.stroke = gcPfdAtMode == 'ARM' ? 'white' : 'lime'
    atMode.textContent = gcPfdAtMode

    if (prevRollMode.val != gcPfdRollMode) {
        prevRollMode.date = now
    } else if (gcPfdRollMode && now - prevRollMode.date < 10000) {
        rollModeChange.style.display = 'block'
    } else {
        rollModeChange.style.display = 'none'
    }
    rollMode.textContent = gcPfdRollMode
    rollArmMode.textContent = gcPfdRollArmMode

    if (prevPitchMode.val != gcPfdPitchMode) {
        prevPitchMode.date = now
    } else if (gcPfdPitchMode && now - prevPitchMode.date < 10000) {
        pitchModeChange.style.display = 'block'
    } else {
        pitchModeChange.style.display = 'none'
    }
    pitchMode.textContent = gcPfdPitchMode
    pitchArmMode.textContent = gcPfdPitchArmMode

    prevAtMode.val = gcPfdAtMode
    prevRollMode.val = gcPfdRollMode
    prevPitchMode.val = gcPfdPitchMode
}

function updateAfdsMode(gcPfdAfdsMode, gcPfdCwsRActive, gcPfdCwsPActive) {
    var now = +new Date()

    var changeDisplay = 'none'
    if (prevAfdsMode.val != gcPfdAfdsMode) {
        prevAfdsMode.date = now
    } else if (gcPfdAfdsMode && now - prevAfdsMode.date < 10000) {
        changeDisplay = 'block'
    }

    if (gcPfdAfdsMode == 'SINGLE CH') {
        afdsModeChange.style.display = 'none'
        afdsMode.textContent = ''
        afdsModeSingleChChange.style.display = changeDisplay
        afdsModeSingleCh.style.display = 'block'
    } else {
        afdsModeChange.style.display = changeDisplay
        afdsMode.textContent = gcPfdAfdsMode
        afdsModeSingleChChange.style.display = 'none'
        afdsModeSingleCh.style.display = 'none'
    }

    if (prevCwsRActive.val != gcPfdCwsRActive) {
        prevCwsRActive.date = now
    } else if (gcPfdCwsRActive == 1 && now - prevCwsRActive.date < 10000) {
        afdsModeCwsRChange.style.display = 'block'
    } else {
        afdsModeCwsRChange.style.display = 'none'
    }
    afdsModeCwsR.style.display = gcPfdCwsRActive == 1 ? 'block' : 'none'

    if (prevCwsPActive.val != gcPfdCwsPActive) {
        prevCwsPActive.date = now
    } else if (gcPfdCwsPActive == 1 && now - prevCwsPActive.date < 10000) {
        afdsModeCwsPChange.style.display = 'block'
    } else {
        afdsModeCwsPChange.style.display = 'none'
    }
    afdsModeCwsP.style.display = gcPfdCwsPActive == 1 ? 'block' : 'none'

    prevAfdsMode.val = gcPfdAfdsMode
    prevCwsRActive.val = gcPfdCwsRActive
    prevCwsPActive.val = gcPfdCwsPActive
}

// p.dataVTrueKtgs
// p.dataVIndMias
function updateMachOrGs(gs, mias) {
    var now = +new Date()

    gs = parseFloat(gs || 0)
    mias = parseFloat(mias || 0)
    if (mias >= 0.40) machGs = true
    if (mias <= 0.38) machGs = false
    machOrGsLabel.textContent = machGs ? '' : 'GS'
    machOrGsText.textContent = machGs ? '.' + (mias * 1000).toFixed() : gs.toFixed()
    if (machGs == true) attrt(machOrGs, 'translate(127 0)')
    if (machGs == false) attrt(machOrGs, 'translate(138 0)')
    if (prevmachGsMode.val != machGs) {
        prevmachGsMode.date = now
    } else if (now - prevmachGsMode.date < 10000) {
        machOrGsBox.style.display = 'block'
    } else {
        machOrGsBox.style.display = 'none'
    }
    prevmachGsMode.val = machGs
}

function updateIlsDme(pedestalNavActiveOled, navId, course, dme, disagree) {
    var nav = parseInt(pedestalNavActiveOled || 0)
    if (nav > 10800 && nav < 11200 && (pedestalNavActiveOled[3] == '1' || pedestalNavActiveOled[3] == '3' || pedestalNavActiveOled[3] == '5' || pedestalNavActiveOled[3] == '7' || pedestalNavActiveOled[3] == '9')) {
        ilsBox.style.display = 'block'
        gsGroup.style.display = 'block'
        locGroup.style.display = 'block'
        risingRwyGroup.style.display = 'block'


        navId = navId || '-----'
        course = parseInt(course || 0)
        dme = parseFloat(dme || 0)
        disagree = parseInt(disagree || 0)

        ilsId.textContent = navId + (navId.length < 5 ? ' ' : '')
        ilsId.style.fill = (disagree == 1 || disagree == 3) ? '#ffbf00' : 'white'
        ilsId.style.textDecoration = (disagree == 1 || disagree == 3) ? 'line-through' : 'none'

        ilsCourse.textContent = '/' + ('000' + course.toFixed()).substring(course.toFixed().length) + '°'
        ilsCourse.style.fill = (disagree == 2 || disagree == 3) ? '#ffbf00' : 'white'
        ilsCourse.style.textDecoration = (disagree == 2 || disagree == 3) ? 'line-through' : 'none'

        if (dme > 100) {
            dmeDist.textContent = dme.toFixed()
        } else if (dme > 0) {
            dmeDist.textContent = dme.toFixed(1)
        } else {
            dmeDist.textContent = '---'
        }
    } else {
        ilsBox.style.display = 'none'
        gsGroup.style.display = 'none'
        locGroup.style.display = 'none'
        risingRwyGroup.style.display = 'none'
    }
}

function updateSpdMark(mark, ias, v, plus) {
    v = parseFloat(v || 0)
    if (v > 0) {
        v += parseFloat(plus || 0)
        var h = (Math.max(45, ias) - v) * 6
        if (h > -380 && h < 380) {
            attrt(mark, 'translate(0 ' + s0(h) + ')')
            mark.style.display = 'block'
            return
        }
    }
    mark.style.display = 'none'
}
function updateSpdMinMaxMark(mark, ias, v) {
    v = parseFloat(v || 0)
    if (v > 0) {
        var h = (Math.max(45, ias) - v) * 6
        attrt(mark, 'translate(0 ' + s0(h) + ')')
        mark.style.display = 'block'
        return
    }
    mark.style.display = 'none'
}

function updateFpv(active, pitch, roll, vpath, hdg, trk) {
    if (active == 1) {
        var r = parseFloat(roll || 0) * Math.PI / 180
        var h = parseFloat(pitch || 0) - parseFloat(vpath || 0)
        var s = _180(trk - hdg)
        var x = h * Math.sin(r) + s * Math.cos(r)
        var y = h * Math.cos(r) - s * Math.sin(r)
        attrt(fpv, 'translate(' + (s1(x / 360 * horizonH) + horizonCenterX) + ' ' + (s1(y / 360 * horizonH) + horizonCenterY) + ')')
        fpv.style.display = 'block'
    } else {
        fpv.style.display = 'none'
    }
}

function updateMarkerBeacon(om, mm, im) {
    markerBeacon.style.display = (om == 1 || mm == 1 || im == 1) ? 'block' : 'none'
    if (im == 1) {
        markerBeaconCircle.style.stroke = 'white'
        markerBeaconText.style.fill = 'white'
        markerBeaconText.textContent = 'IM'
    } else if (mm == 1) {
        markerBeaconCircle.style.stroke = '#ffbf00'
        markerBeaconText.style.fill = '#ffbf00'
        markerBeaconText.textContent = 'MM'
    } else if (om == 1) {
        markerBeaconCircle.style.stroke = '#00bbff'
        markerBeaconText.style.fill = '#00bbff'
        markerBeaconText.textContent = 'OM'
    }
}

function s0(v) {
    return v.toFixed()
}

function s1(v) {
    return v.toFixed(1)
}

function attr(elem, name, val) {
    if (elem['_prev_' + name] != val) {
        elem.setAttribute(name, val)
        elem['_prev_' + name] = val
    }
}
function attrt(elem, val) {
    if (elem['_prev_transform'] != val) {
        elem.setAttribute('transform', val)
        elem['_prev_transform'] = val
        // console.log('attrt', elem.id, val)
    }
}

function _180(val) {
    val = val % 360
    if (val > 180) val -= 360
    if (val <= -180) val += 360
    return val
}
  return module.exports;
})();

// ---------------- nd ----------------
window.B738Logic.nd = (function () {
  var module = { exports: {} };
  var exports = module.exports;
// svg elements
var svg, elems
var gTopLeft, gTopCenter, gTopRight, gCenterLeft, gCenterRight, gBottomLeft, gBottomCenter, gBottomRight, gCompass90, gCompass360, devHelper
var gs, tas, wind, windArrow
var hdgGroup, hdg, hdgTrk, truMag, trkMapLine
var trIlsSrc, trWpId, trNavId, trEta, trCrs, trCrsLbl, trCrsVal, trWpDist, trWpDistVal, trWpDistLbl, trDme, trDmeLbl, trDmeVal
var clStatusGroup, clStatusArpt, clStatusWpt, clStatusSta, clStatusWxr, clStatusWxr2, clStatusWxr3
var gsGroup, gsDiamond
var vorAdf1Lbl, vorAdf1WpId, vorAdf1Dme, vorAdf1DmeLbl, vorAdf1DmeVal, bcFmcLSrc, bcFmcRSrc
var vorAdf2Lbl, vorAdf2WpId, vorAdf2Dme, vorAdf2DmeLbl, vorAdf2DmeVal
var plan, planArcs, planLetters, planLabels, planLabel1, planLabel2, planLabel3, planLabel4
var modeFreqDisagree
var g90, rangeArcs90, trkInd90, trkIndLong90, trkIndShot90, trkIndLabel90
var compass90, selHdgBug90, selHdgLine90
var vorCrsPtr90, vorCrsLocPtr90, vorCrsToFrom90
var staArrowR90, staArrowL90, altArc90, trendVector90, aplSym90, curHdgPtr90
var g360, compass360AppVorPointers, trkInd360, trkIndLong360, trkIndShot360, trkIndShotB360, trkIndUpLabel360, trkIndDnLabel360
var compass360, selHdgBug360, compass360AppVorLabels, compass360MapLabels, selHdgLine360
var vorCrsPtr360, vorCrsToFromPtr360, vorCrsLocPtr360, vorCrsToFrom360
var staArrowR360, staArrowL360, altArc360, trendVector360, aplSym360, aplSymVor360, curHdgPtr360
var posAdf190, posAdf290, posVor190, posVor290, posAdf1360, posAdf2360, posVor1360, posVor2360
var posAdf1Text90, posAdf2Text90, posVor1Text90, posVor2Text90, posAdf1Text360, posAdf2Text360, posVor1Text360, posVor2Text360
var vor1Crs90, vor2Crs90, vor1Crs360, vor2Crs360
var vor1CrsText90, vor2CrsText90, vor1CrsText360, vor2CrsText360
var gLegs90, gSta90, gArpt90, gWpt90, gLegLines90, gFixes90, gLegs360, gSta360, gArpt360, gWpt360, gLegLines360, gFixes360
var arptDepRwyL90, arptDepRwyR90, arptDepRwyB90, arptDepRwyA90, arptArrRwyL90, arptArrRwyR90, arptArrRwyB90, arptArrRwyA90
var arptDepRwyL360, arptDepRwyR360, arptDepRwyB360, arptDepRwyA360, arptArrRwyL360, arptArrRwyR360, arptArrRwyB360, arptArrRwyA360
var arptDepRwyT90, arptArrRwyT90, arptDepRwyT360, arptArrRwyT360

// consts
const CtrX = 500
const Ctr90Y = 800
const Ctr360Y = 550

// common vars
var windIsShown
var mainpanelCourseOled // int
var ctrActive, vsdActive, wxrActive, staActive, wptActive, arptActive, dataActive, posActive, terrActive
var mainpanelEfisModeSel // 0 - app, 1 - vor, 2 - map, 3 - pln
var mainpanelEfisZoomSel // int 5, 10, 20, 40, 80, 160, 320, 640
var mainpanelEfisVor1Adf1Sel // 0 - off, 1 - vor, 2 - adf
var mainpanelEfisVor2Adf2Sel // 0 - off, 1 - vor, 2 - adf
var gcNdWpId, gcNdNavId, gcNdWpEta, gcNdWpDist, gcNdNavDme, dataNavType, dataNavLoc, dataNavGs, dataNavToFromFlag
var gcNdModeFreqDisagree, gcNdAltRangeArcDist
var gcNdVor1MapSta, gcNdVor2MapSta
var mapElems = {}, tunedStas = {}

document.getElementById('nd').addEventListener("load", function () {
    svg = document.getElementById('nd').contentDocument
    elems = []
    devHelper = reg('devHelper')
    gTopLeft = reg('gTopLeft')
    gs = reg('gs')
    tas = reg('tas')
    wind = reg('wind')
    windArrow = reg('windArrow')
    gTopCenter = reg('gTopCenter')
    hdgGroup = reg('hdgGroup')
    hdg = reg('hdg')
    hdgTrk = reg('hdgTrk')
    truMag = reg('truMag')
    trkMapLine = reg('trkMapLine')
    gTopRight = reg('gTopRight')
    trIlsSrc = reg('trIlsSrc')
    trWpId = reg('trWpId')
    trNavId = reg('trNavId')
    trEta = reg('trEta')
    trCrs = reg('trCrs')
    trCrsLbl = reg('trCrsLbl')
    trCrsVal = reg('trCrsVal')
    trWpDist = reg('trWpDist')
    trWpDistVal = reg('trWpDistVal')
    trWpDistLbl = reg('trWpDistLbl')
    trDme = reg('trDme')
    trDmeLbl = reg('trDmeLbl')
    trDmeVal = reg('trDmeVal')
    gCenterLeft = reg('gCenterLeft')
    clStatusGroup = reg('clStatusGroup')
    clStatusArpt = reg('clStatusArpt')
    clStatusWpt = reg('clStatusWpt')
    clStatusSta = reg('clStatusSta')
    clStatusWxr = reg('clStatusWxr')
    clStatusWxr2 = reg('clStatusWxr2')
    clStatusWxr3 = reg('clStatusWxr3')
    gCenterRight = reg('gCenterRight')
    gsGroup = reg('gsGroup')
    gsDiamond = reg('gsDiamond')
    gBottomLeft = reg('gBottomLeft')
    vorAdf1Lbl = reg('vorAdf1Lbl')
    vorAdf1WpId = reg('vorAdf1WpId')
    vorAdf1Dme = reg('vorAdf1Dme')
    vorAdf1DmeLbl = reg('vorAdf1DmeLbl')
    vorAdf1DmeVal = reg('vorAdf1DmeVal')
    gBottomCenter = reg('gBottomCenter')
    bcFmcLSrc = reg('bcFmcLSrc')
    bcFmcRSrc = reg('bcFmcRSrc')
    gBottomRight = reg('gBottomRight')
    vorAdf2Lbl = reg('vorAdf2Lbl')
    vorAdf2WpId = reg('vorAdf2WpId')
    vorAdf2Dme = reg('vorAdf2Dme')
    vorAdf2DmeLbl = reg('vorAdf2DmeLbl')
    vorAdf2DmeVal = reg('vorAdf2DmeVal')
    plan = reg('plan')
    planArcs = reg('planArcs')
    planLetters = reg('planLetters')
    planLabels = reg('planLabels')
    planLabel1 = reg('planLabel1')
    planLabel2 = reg('planLabel2')
    planLabel3 = reg('planLabel3')
    planLabel4 = reg('planLabel4')
    g90 = reg('g90')
    rangeArcs90 = reg('rangeArcs90')
    trkInd90 = reg('trkInd90')
    trkIndLong90 = reg('trkIndLong90')
    trkIndShot90 = reg('trkIndShot90')
    trkIndLabel90 = reg('trkIndLabel90')
    compass90 = reg('compass90')
    selHdgBug90 = reg('selHdgBug90')
    gCompass90 = reg('gCompass90')
    selHdgLine90 = reg('selHdgLine90')
    vorCrsPtr90 = reg('vorCrsPtr90')
    vorCrsLocPtr90 = reg('vorCrsLocPtr90')
    staArrowR90 = reg('staArrowR90')
    staArrowL90 = reg('staArrowL90')
    altArc90 = reg('altArc90')
    trendVector90 = reg('trendVector90')
    aplSym90 = reg('aplSym90')
    curHdgPtr90 = reg('curHdgPtr90')
    g360 = reg('g360')
    compass360AppVorPointers = reg('compass360AppVorPointers')
    trkInd360 = reg('trkInd360')
    trkIndLong360 = reg('trkIndLong360')
    trkIndShot360 = reg('trkIndShot360')
    trkIndShotB360 = reg('trkIndShotB360')
    trkIndUpLabel360 = reg('trkIndUpLabel360')
    trkIndDnLabel360 = reg('trkIndDnLabel360')
    compass360 = reg('compass360')
    selHdgBug360 = reg('selHdgBug360')
    gCompass360 = reg('gCompass360')
    compass360AppVorLabels = reg('compass360AppVorLabels')
    compass360MapLabels = reg('compass360MapLabels')
    selHdgLine360 = reg('selHdgLine360')
    vorCrsPtr360 = reg('vorCrsPtr360')
    vorCrsToFromPtr360 = reg('vorCrsToFromPtr360')
    vorCrsLocPtr360 = reg('vorCrsLocPtr360')
    staArrowR360 = reg('staArrowR360')
    staArrowL360 = reg('staArrowL360')
    altArc360 = reg('altArc360')
    trendVector360 = reg('trendVector360')
    aplSym360 = reg('aplSym360')
    aplSymVor360 = reg('aplSymVor360')
    curHdgPtr360 = reg('curHdgPtr360')
    vorCrsToFrom90 = reg('vorCrsToFrom90')
    vorCrsToFrom360 = reg('vorCrsToFrom360')
    modeFreqDisagree = reg('modeFreqDisagree')
    posAdf190 = reg('posAdf190')
    posAdf290 = reg('posAdf290')
    posVor190 = reg('posVor190')
    posVor290 = reg('posVor290')
    posAdf1360 = reg('posAdf1360')
    posAdf2360 = reg('posAdf2360')
    posVor1360 = reg('posVor1360')
    posVor2360 = reg('posVor2360')
    posAdf1Text90 = reg('posAdf1Text90')
    posAdf2Text90 = reg('posAdf2Text90')
    posVor1Text90 = reg('posVor1Text90')
    posVor2Text90 = reg('posVor2Text90')
    posAdf1Text360 = reg('posAdf1Text360')
    posAdf2Text360 = reg('posAdf2Text360')
    posVor1Text360 = reg('posVor1Text360')
    posVor2Text360 = reg('posVor2Text360')
    vor1Crs90 = reg('vor1Crs90')
    vor2Crs90 = reg('vor2Crs90')
    vor1Crs360 = reg('vor1Crs360')
    vor2Crs360 = reg('vor2Crs360')
    vor1CrsText90 = reg('vor1CrsText90')
    vor2CrsText90 = reg('vor2CrsText90')
    vor1CrsText360 = reg('vor1CrsText360')
    vor2CrsText360 = reg('vor2CrsText360')
    gLegs90 = reg('gLegs90')
    gSta90 = reg('gSta90')
    gArpt90 = reg('gArpt90')
    gWpt90 = reg('gWpt90')
    gFixes90 = reg('gFixes90')
    gLegs360 = reg('gLegs360')
    gSta360 = reg('gSta360')
    gArpt360 = reg('gArpt360')
    gWpt360 = reg('gWpt360')
    gFixes360 = reg('gFixes360')
    gLegLines90 = reg('gLegLines90')
    gLegLines360 = reg('gLegLines360')
    arptDepRwyL90 = reg('arptDepRwyL90')
    arptDepRwyR90 = reg('arptDepRwyR90')
    arptDepRwyB90 = reg('arptDepRwyB90')
    arptDepRwyA90 = reg('arptDepRwyA90')
    arptDepRwyT90 = reg('arptDepRwyT90')
    arptArrRwyL90 = reg('arptArrRwyL90')
    arptArrRwyR90 = reg('arptArrRwyR90')
    arptArrRwyB90 = reg('arptArrRwyB90')
    arptArrRwyA90 = reg('arptArrRwyA90')
    arptArrRwyT90 = reg('arptArrRwyT90')
    arptDepRwyL360 = reg('arptDepRwyL360')
    arptDepRwyR360 = reg('arptDepRwyR360')
    arptDepRwyB360 = reg('arptDepRwyB360')
    arptDepRwyA360 = reg('arptDepRwyA360')
    arptDepRwyT360 = reg('arptDepRwyT360')
    arptArrRwyL360 = reg('arptArrRwyL360')
    arptArrRwyR360 = reg('arptArrRwyR360')
    arptArrRwyB360 = reg('arptArrRwyB360')
    arptArrRwyA360 = reg('arptArrRwyA360')
    arptArrRwyT360 = reg('arptArrRwyT360')
})


module.exports = function (p, isCpt) {
    if (!svg) return

    // hide all
    for (var i = 0; i < elems.length; i++) {
        elems[i].isShown = false
    }

    // hide all dynamic map elements
    for (const key in mapElems) {
        if (mapElems.hasOwnProperty(key)) {
            mapElems[key].isShown = false
        }
    }

    if (isCpt) {
        // capitan elements
        mainpanelCourseOled = p.mainpanelLCourseOled
        mainpanelEfisModeSel = p.mainpanelLEfisModeSel
        mainpanelEfisZoomSel = p.mainpanelLEfisZoomSel
        mainpanelEfisVor1Adf1Sel = p.mainpanelLEfisVor1Adf1Sel
        mainpanelEfisVor2Adf2Sel = p.mainpanelLEfisVor2Adf2Sel
        ctrActive = p.gcNdCaptCtrActive
        vsdActive = p.gcNdCaptVsdActive
        wxrActive = p.gcNdCaptWxrActive
        staActive = p.gcNdCaptStaActive
        wptActive = p.gcNdCaptWptActive
        arptActive = p.gcNdCaptArptActive
        dataActive = p.gcNdCaptDataActive
        posActive = p.gcNdCaptPosActive
        terrActive = p.gcNdCaptTerrActive
        gcNdWpId = p.gcNdCaptWpId
        gcNdNavId = p.gcNdCaptNavId
        gcNdWpEta = p.gcNdCaptWpEta
        gcNdWpDist = p.gcNdCaptWpDist
        gcNdNavDme = p.gcNdCaptNavDme
        dataNavLoc = p.dataNav1Loc
        dataNavGs = p.dataNav1Gs
        dataNavToFromFlag = p.dataNav1ToFromFlag
        gcNdModeFreqDisagree = p.gcNdCaptModeFreqDisagree
        dataNavType = p.dataNav1Type
        gcNdVor1MapSta = p.gcNdCaptVor1MapSta
        gcNdVor2MapSta = p.gcNdCaptVor2MapSta
        gcNdAltRangeArcDist = p.gcNdCaptAltRangeArcDist
    } else {
        // f/o elements
        mainpanelCourseOled = p.mainpanelRCourseOled
        mainpanelEfisModeSel = p.mainpanelREfisModeSel
        mainpanelEfisZoomSel = p.mainpanelREfisZoomSel
        mainpanelEfisVor1Adf1Sel = p.mainpanelREfisVor1Adf1Sel
        mainpanelEfisVor2Adf2Sel = p.mainpanelREfisVor2Adf2Sel
        ctrActive = p.gcNdFoCtrActive
        vsdActive = p.gcNdFoVsdActive
        wxrActive = p.gcNdFoWxrActive
        staActive = p.gcNdFoStaActive
        wptActive = p.gcNdFoWptActive
        arptActive = p.gcNdFoArptActive
        dataActive = p.gcNdFoDataActive
        posActive = p.gcNdFoPosActive
        terrActive = p.gcNdFoTerrActive
        gcNdWpId = p.gcNdFoWpId
        gcNdNavId = p.gcNdFoNavId
        gcNdWpEta = p.gcNdFoWpEta
        gcNdWpDist = p.gcNdFoWpDist
        gcNdNavDme = p.gcNdFoNavDme
        dataNavLoc = p.dataNav2Loc
        dataNavGs = p.dataNav2Gs
        dataNavToFromFlag = p.dataNav2ToFromFlag
        gcNdModeFreqDisagree = p.gcNdFoModeFreqDisagree
        dataNavType = p.dataNav2Type
        gcNdVor1MapSta = p.gcNdFoVor1MapSta
        gcNdVor2MapSta = p.gcNdFoVor2MapSta
        gcNdAltRangeArcDist = p.gcNdFoAltRangeArcDist
    }

    var _trk = f(p.dataMagTrack)
    var _hdg = f(p.dataMagHeading)

    // common
    show(gTopLeft, gs, tas)
    gs.textContent = ff(p.dataVTrueKtgs)
    if (f(p.dataVTrueKtgs) < 29.5) {
        gs.style.fontSize = 60
        gs.setAttribute('transform', 'translate(0 7)')
    } else {
        gs.style.fontSize = 44
        gs.setAttribute('transform', 'translate(0 0)')
    }
    tas.textContent = f(p.dataVTas) >= 102 ? ff(p.dataVTas) : '---'
    wind.textContent = formatDegrees360(p.dataWindMagDir) + '°/' + ff(p.dataWindSpeed)
    if (f(p.dataWindSpeed) > 6) {
        windIsShown = true
    }
    if (f(p.dataWindSpeed) < 4 || f(p.dataVTas) < 102) {
        windIsShown = false
    }

    // common bottom
    if (mainpanelEfisVor1Adf1Sel == 1 || mainpanelEfisVor1Adf1Sel == 2) {
        show(gBottomLeft, vorAdf1Lbl, vorAdf1WpId)
        if (mainpanelEfisVor1Adf1Sel == 1) {
            show(vorAdf1Dme, vorAdf1DmeLbl, vorAdf1DmeVal)
            vorAdf1Lbl.textContent = 'VOR 1'
            if (p.dataNav1Type != 0 && p.dataNav1Type != 3) {
                vorAdf1WpId.textContent = '------'
                vorAdf1DmeVal.textContent = '---'
            } else {
                vorAdf1WpId.textContent = p.gcNdCaptNavId
                if (f(p.gcNdCaptNavDme) >= 100) {
                    vorAdf1DmeVal.textContent = ff(p.gcNdCaptNavDme)
                } else if (f(p.gcNdCaptNavDme) > 0) {
                    vorAdf1DmeVal.textContent = f(p.gcNdCaptNavDme).toFixed(1)
                } else {
                    vorAdf1DmeVal.textContent = '---'
                }
            }
            vorAdf1Lbl.style.fill = '#00ff00'
            vorAdf1WpId.style.fill = '#00ff00'
            if (p.dataNav1Type == 3) {
                staArrowL90.setAttribute('transform', 'rotate(' + f(p.gcNdVor1Dir) + ' ' + CtrX + ' ' + Ctr90Y + ')')
                staArrowL360.setAttribute('transform', 'rotate(' + f(p.gcNdVor1Dir) + ' ' + CtrX + ' ' + Ctr360Y + ')')
                staArrowL90.style.stroke = '#00ff00'
                staArrowL360.style.stroke = '#00ff00'
                show(staArrowL90, staArrowL360)
            }
        }
        if (mainpanelEfisVor1Adf1Sel == 2) {
            vorAdf1Lbl.textContent = 'ADF 1'
            vorAdf1WpId.textContent = p.gcNdAdf1Id
            vorAdf1Lbl.style.fill = '#00bbff'
            vorAdf1WpId.style.fill = '#00bbff'
            if (p.dataAdf1Type != 0) {
                staArrowL90.setAttribute('transform', 'rotate(' + f(p.gcNdAdf1Dir) + ' ' + CtrX + ' ' + Ctr90Y + ')')
                staArrowL360.setAttribute('transform', 'rotate(' + f(p.gcNdAdf1Dir) + ' ' + CtrX + ' ' + Ctr360Y + ')')
                staArrowL90.style.stroke = '#00bbff'
                staArrowL360.style.stroke = '#00bbff'
                show(staArrowL90, staArrowL360)
            }
        }
    }
    if (mainpanelEfisVor2Adf2Sel == 1 || mainpanelEfisVor2Adf2Sel == 2) {
        show(gBottomRight, vorAdf2Lbl, vorAdf2WpId)
        if (mainpanelEfisVor2Adf2Sel == 1) {
            show(vorAdf2Dme, vorAdf2DmeLbl, vorAdf2DmeVal)
            vorAdf2Lbl.textContent = 'VOR 2'
            if (p.dataNav2Type != 0 && p.dataNav2Type != 3) {
                vorAdf2WpId.textContent = '------'
                vorAdf2DmeVal.textContent = '---'
            } else {
                vorAdf2WpId.textContent = p.gcNdFoNavId
                if (f(p.gcNdFoNavDme) >= 100) {
                    vorAdf2DmeVal.textContent = ff(p.gcNdFoNavDme)
                } else if (f(p.gcNdFoNavDme) > 0) {
                    vorAdf2DmeVal.textContent = f(p.gcNdFoNavDme).toFixed(1)
                } else {
                    vorAdf2DmeVal.textContent = '---'
                }
            }
            vorAdf2Lbl.style.fill = '#00ff00'
            vorAdf2WpId.style.fill = '#00ff00'
            if (p.dataNav2Type == 3) {
                staArrowR90.setAttribute('transform', 'rotate(' + f(p.gcNdVor2Dir) + ' ' + CtrX + ' ' + Ctr90Y + ')')
                staArrowR360.setAttribute('transform', 'rotate(' + f(p.gcNdVor2Dir) + ' ' + CtrX + ' ' + Ctr360Y + ')')
                staArrowR90.style.stroke = '#00ff00'
                staArrowR360.style.stroke = '#00ff00'
                show(staArrowR90, staArrowR360)
            }
        }
        if (mainpanelEfisVor2Adf2Sel == 2) {
            vorAdf2Lbl.textContent = 'ADF 2'
            vorAdf2WpId.textContent = p.gcNdAdf2Id
            vorAdf2Lbl.style.fill = '#00bbff'
            vorAdf2WpId.style.fill = '#00bbff'
            if (p.dataAdf2Type != 0) {
                staArrowR90.setAttribute('transform', 'rotate(' + f(p.gcNdAdf2Dir) + ' ' + CtrX + ' ' + Ctr90Y + ')')
                staArrowR360.setAttribute('transform', 'rotate(' + f(p.gcNdAdf2Dir) + ' ' + CtrX + ' ' + Ctr360Y + ')')
                staArrowR90.style.stroke = '#00bbff'
                staArrowR360.style.stroke = '#00bbff'
                show(staArrowR90, staArrowR360)
            }
        }
    }

    // common zoom
    trkIndLabel90.textContent = mainpanelEfisZoomSel / 2
    trkIndUpLabel360.textContent = mainpanelEfisZoomSel / 2
    trkIndDnLabel360.textContent = mainpanelEfisZoomSel / 2
    planLabel1.textContent = mainpanelEfisZoomSel
    planLabel2.textContent = mainpanelEfisZoomSel / 2
    planLabel3.textContent = mainpanelEfisZoomSel / 2
    planLabel4.textContent = mainpanelEfisZoomSel

    // common top right
    // map pln
    trWpId.textContent = gcNdWpId
    trEta.textContent = gcNdWpEta
    if (f(gcNdWpDist) >= 100) {
        trWpDistVal.textContent = ff(gcNdWpDist)
    } else {
        trWpDistVal.textContent = f(gcNdWpDist).toFixed(1)
    }

    if (mainpanelEfisModeSel != 3) { // not pln
        show(gTopCenter, hdgGroup, hdg, hdgTrk, truMag)
        show(selHdgBug90, selHdgLine90, selHdgBug360, selHdgLine360)
        show(gCenterLeft, clStatusGroup)
        if (ctrActive == 1) {
            show(g360, compass360, gCompass360, trkInd360, curHdgPtr360)
            if (mainpanelEfisModeSel == 2) {
                show(aplSym360)
            } else {
                show(aplSymVor360)
            }
            hdgGroup.setAttribute('transform', 'translate(0 80)')
        } else {
            show(g90, compass90, gCompass90, rangeArcs90, trkInd90, curHdgPtr90, trkIndLabel90, aplSym90)
            hdgGroup.setAttribute('transform', '')
        }
        if (mainpanelEfisModeSel == 2) { // map
            show(compass360MapLabels, trkIndShot90, trkIndShot360, trkIndShotB360, trkIndUpLabel360, trkIndDnLabel360)
            if (ctrActive != 1) {
                show(trkMapLine)
            }
        } else {
            show(compass360AppVorPointers, compass360AppVorLabels, trkIndLong90, trkIndLong360)
        }
        if (wxrActive == 1) {
            show(clStatusWxr, clStatusWxr2, clStatusWxr3)
            if (p.pedestalWxRadarSel == 1) {
                clStatusWxr.textContent = 'WX'
            } else if (p.pedestalWxRadarSel == 2) {
                clStatusWxr.textContent = 'WX+T'
            } else {
                clStatusWxr.textContent = 'WRX'
            }
            clStatusWxr2.textContent = (f(p.pedestalWxRadarTiltRes) * 30 - 15).toFixed()
            if (clStatusWxr2.textContent[0] != '-') {
                clStatusWxr2.textContent = '+' + clStatusWxr2.textContent
            }
        }
    }

    if (mainpanelEfisModeSel == 0 || mainpanelEfisModeSel == 1) { // app, vor
        hdgTrk.textContent = ' HDG'
        hdg.textContent = formatDegrees360(_hdg)
        trkInd90.setAttribute('transform', 'rotate(' + (_trk - _hdg) + ' ' + CtrX + ' ' + Ctr90Y + ')')
        trkInd360.setAttribute('transform', 'rotate(' + (_trk - _hdg) + ' ' + CtrX + ' ' + Ctr360Y + ')')
        compass90.setAttribute('transform', 'rotate(' + -_hdg + ' ' + CtrX + ' ' + Ctr90Y + ')')
        compass360.setAttribute('transform', 'rotate(' + -_hdg + ' ' + CtrX + ' ' + Ctr360Y + ')')
        curHdgPtr90.setAttribute('transform', '')
        curHdgPtr360.setAttribute('transform', '')
        selHdgBug90.setAttribute('transform', 'rotate(' + f(p.mainpanelHeadingOled) + ' ' + CtrX + ' ' + Ctr90Y + ')')
        selHdgLine90.setAttribute('transform', 'rotate(' + f(p.mainpanelHeadingOled) + ' ' + CtrX + ' ' + Ctr90Y + ')')
        selHdgBug360.setAttribute('transform', 'rotate(' + f(p.mainpanelHeadingOled) + ' ' + CtrX + ' ' + Ctr360Y + ')')
        selHdgLine360.setAttribute('transform', 'rotate(' + f(p.mainpanelHeadingOled) + ' ' + CtrX + ' ' + Ctr360Y + ')')

        if (windIsShown) {
            show(wind, windArrow)
            windArrow.setAttribute('transform', 'rotate(' + (f(p.dataWindMagDir) - _hdg) + ' 50 130)')
        } else if (!windIsShown && f(p.dataVTas) < 102) {
            wind.textContent = '---°/---'
            show(wind)
        }

        if (gcNdModeFreqDisagree == 1) {
            show(modeFreqDisagree)
        }

        show(vorCrsPtr90, vorCrsPtr360)
        vorCrsPtr90.setAttribute('transform', 'rotate(' + f(mainpanelCourseOled) + ' ' + CtrX + ' ' + Ctr90Y + ')')
        vorCrsPtr360.setAttribute('transform', 'rotate(' + f(mainpanelCourseOled) + ' ' + CtrX + ' ' + Ctr360Y + ')')

        if (mainpanelEfisModeSel == 0) { // app
            // common top right
            trIlsSrc.textContent = isCpt ? 'ILS 1' : 'ILS 2'
            trCrsVal.textContent = formatDegrees360(mainpanelCourseOled)
            if (dataNavType == 0 || dataNavType != 3) {
                trNavId.textContent = gcNdNavId
                if (f(gcNdNavDme) >= 100) {
                    trDmeVal.textContent = ff(gcNdNavDme)
                } else if (f(gcNdNavDme) > 0) {
                    trDmeVal.textContent = f(gcNdNavDme).toFixed(1)
                } else {
                    trDmeVal.textContent = '---'
                }
            } else {
                trNavId.textContent = '------'
                trDmeVal.textContent = '---'
            }
            show(gCenterRight, gsGroup)
            if (gcNdModeFreqDisagree != 1 && (dataNavType == 4 || dataNavType == 5 || dataNavType == 10)) {
                show(vorCrsLocPtr90, vorCrsLocPtr360)
            }
            if (gcNdModeFreqDisagree != 1 && (dataNavType == 6 || dataNavType == 10)) {
                show(gsDiamond)
            }
            // localizer            
            if (Math.abs(f(dataNavLoc)) < 2.4) {
                vorCrsLocPtr90.style.fill = '#ff00ff'
                vorCrsLocPtr360.style.fill = '#ff00ff'
            } else {
                vorCrsLocPtr90.style.fill = 'none'
                vorCrsLocPtr360.style.fill = 'none'
            }
            // deviation
            gsDiamond.setAttribute('transform', 'translate(0 ' + (80 * f(dataNavGs)) + ')')
            if (Math.abs(f(dataNavGs)) < 2.4) {
                gsDiamond.style.fill = '#ff00ff'
            } else {
                gsDiamond.style.fill = 'none'
            }
            if (ctrActive == 1) {
            } else {
            }
        }

        if (mainpanelEfisModeSel == 1) { // vor
            // common top right
            trIlsSrc.textContent = isCpt ? 'VOR 1' : 'VOR 2'
            trCrsVal.textContent = formatDegrees360(mainpanelCourseOled)
            if (dataNavType == 0 || dataNavType == 3) {
                trNavId.textContent = gcNdNavId
                if (f(gcNdNavDme) >= 100) {
                    trDmeVal.textContent = ff(gcNdNavDme)
                } else if (f(gcNdNavDme) > 0) {
                    trDmeVal.textContent = f(gcNdNavDme).toFixed(1)
                } else {
                    trDmeVal.textContent = '---'
                }
            } else {
                trNavId.textContent = '------'
                trDmeVal.textContent = '---'
            }
            if (gcNdModeFreqDisagree != 1 && dataNavType != 0) {
                show(vorCrsLocPtr90, vorCrsLocPtr360)
            }
            vorCrsLocPtr90.style.fill = 'none'
            vorCrsLocPtr360.style.fill = 'none'
            // to-from
            if (dataNavToFromFlag == 1) {
                show(vorCrsToFromPtr360, vorCrsToFrom90, vorCrsToFrom360)
                vorCrsToFrom90.textContent = 'TO'
                vorCrsToFrom360.textContent = 'TO'
                vorCrsToFromPtr360.setAttribute('transform', '')
            } else if (dataNavToFromFlag == 2) {
                show(vorCrsToFromPtr360, vorCrsToFrom90, vorCrsToFrom360)
                vorCrsToFrom90.textContent = 'FROM'
                vorCrsToFrom360.textContent = 'FROM'
                vorCrsToFromPtr360.setAttribute('transform', 'rotate(180 ' + CtrX + ' ' + Ctr360Y + ')')
            }
            if (ctrActive == 1) {
            } else {
            }
        }

        // localizer
        vorCrsLocPtr90.setAttribute('transform', 'translate(' + (75 * f(dataNavLoc)) + ' 0)')
        vorCrsLocPtr360.setAttribute('transform', 'translate(' + (75 * f(dataNavLoc)) + ' 0)')

        // top right
        show(gTopRight, trNavId, trIlsSrc, trCrs, trCrsLbl, trCrsVal, trDme, trDmeLbl, trDmeVal)
    }

    if (mainpanelEfisModeSel == 2) { // map
        hdgTrk.textContent = 'TRK'
        hdg.textContent = formatDegrees360(_trk)
        trkInd90.setAttribute('transform', '')
        trkInd360.setAttribute('transform', '')
        compass90.setAttribute('transform', 'rotate(' + -_trk + ' ' + CtrX + ' ' + Ctr90Y + ')')
        compass360.setAttribute('transform', 'rotate(' + -_trk + ' ' + CtrX + ' ' + Ctr360Y + ')')
        curHdgPtr90.setAttribute('transform', 'rotate(' + (_hdg - _trk) + ' ' + CtrX + ' ' + Ctr90Y + ')')
        curHdgPtr360.setAttribute('transform', 'rotate(' + (_hdg - _trk) + ' ' + CtrX + ' ' + Ctr360Y + ')')
        selHdgBug90.setAttribute('transform', 'rotate(' + f(p.mainpanelHeadingOled) + ' ' + CtrX + ' ' + Ctr90Y + ')')
        selHdgLine90.setAttribute('transform', 'rotate(' + f(p.mainpanelHeadingOled) + ' ' + CtrX + ' ' + Ctr90Y + ')')
        selHdgBug360.setAttribute('transform', 'rotate(' + f(p.mainpanelHeadingOled) + ' ' + CtrX + ' ' + Ctr360Y + ')')
        selHdgLine360.setAttribute('transform', 'rotate(' + f(p.mainpanelHeadingOled) + ' ' + CtrX + ' ' + Ctr360Y + ')')

        if (windIsShown) {
            show(wind, windArrow)
            windArrow.setAttribute('transform', 'rotate(' + (f(p.dataWindMagDir) - _trk) + ' 50 130)')
        } else if (!windIsShown && f(p.dataVTas) < 102) {
            wind.textContent = '---°/---'
            show(wind)
        }

        if (parseFloat(gcNdAltRangeArcDist || 0) > 0) {
            // altitude range arc
            const radius = parseFloat(gcNdAltRangeArcDist || 0)
            const factor = (ctrActive == 1 ? 350 : 700) / mainpanelEfisZoomSel
            if ((radius * factor) < (ctrActive == 1 ? 300 : 610) && (radius * factor) > 30) {
                const d = describeArc(CtrX, (ctrActive == 1 ? Ctr360Y : Ctr90Y), radius * factor, -22, 22)
                attr((ctrActive == 1 ? altArc360 : altArc90), 'd', d)
                show(altArc90, altArc360)
            }
        }

        if (parseFloat(p.dataVTrueKtgs || 0) > 100) {
            // position trend vector
            show(trendVector90, trendVector360)

            const dataVTrueKtgs = parseFloat(p.dataVTrueKtgs || 0)
            let dataRollDeg = parseFloat(p.dataRollDeg || 0)
            if (dataRollDeg > 45) dataRollDeg = 45
            if (dataRollDeg < -45) dataRollDeg = -45
            if (Math.abs(dataRollDeg) < 0.05) dataRollDeg = 0.05

            let sec = 90
            if (mainpanelEfisZoomSel == 20) sec = 60
            else if (mainpanelEfisZoomSel <= 10) sec = 30
            const factor = (ctrActive == 1 ? 350 : 700) / mainpanelEfisZoomSel

            const radius = Math.abs(dataVTrueKtgs * dataVTrueKtgs / (68578.83369 * Math.tan(dataRollDeg * Math.PI / 180.0)))
            const L = dataVTrueKtgs * 0.0002778 * sec
            const angle = L / radius
            const y = Math.sin(angle) * radius * factor * -1
            const x = (1 - Math.cos(angle)) * radius * factor * dataRollDeg / Math.abs(dataRollDeg)

            const d = ['M', CtrX, ctrActive == 1 ? Ctr360Y : Ctr90Y, 'a', radius * factor, radius * factor, 0, 0, dataRollDeg > 0 ? 1 : 0, x, y].join(' ')
            attr(trendVector90, 'd', d)
            attr(trendVector360, 'd', d)

            let dash = L * factor
            if (mainpanelEfisZoomSel == 20) dash = L * factor / 2 - 2
            else if (mainpanelEfisZoomSel > 20) dash = L * factor / 3 - 3
            attr(trendVector90, 'stroke-dasharray', dash + ' 5')
            attr(trendVector360, 'stroke-dasharray', dash + ' 5')

            attr(trkIndShot90, 'y2', 795 - L * factor)
            attr(trkIndShotB360, 'y2', 545 - L * factor)
        } else {
            attr(trkIndShot90, 'y2', 780)
            attr(trkIndShotB360, 'y2', 530)
        }

        tunedStas = {}
        if (p.dataNav1Type == 3 && gcNdVor1MapSta) {
            // console.log(1, gcNdVor1MapSta)
            var sta = gcNdVor1MapSta.split('@')
            var vorCrs = ctrActive == 1 ? vor1Crs360 : vor1Crs90
            var vorCrsText = ctrActive == 1 ? vor1CrsText360 : vor1CrsText90
            drawTunedSta(sta, _trk, vorCrs, vorCrsText)
            show(gSta90, gSta360)
        }
        if (p.dataNav2Type == 3 && gcNdVor2MapSta && gcNdVor1MapSta != gcNdVor2MapSta) {
            // console.log(2, gcNdVor2MapSta)
            var sta = gcNdVor2MapSta.split('@')
            var vorCrs = ctrActive == 1 ? vor2Crs360 : vor2Crs90
            var vorCrsText = ctrActive == 1 ? vor2CrsText360 : vor2CrsText90
            drawTunedSta(sta, _trk, vorCrs, vorCrsText)
            show(gSta90, gSta360)
        }

        var excludedArpts = []
        if (p.gcNdArptDep && mainpanelEfisZoomSel > 40) {
            var arpt = p.gcNdArptDep.split(',')
            show(gArpt90, gArpt360, arptDepRwyL90, arptDepRwyL360)
            drawPoint(arpt[5] + 'x' + arpt[4], 'arpt', 7, parseFloat(arpt[0]), parseFloat(arpt[1] - _trk), arpt[5], arpt[4])
            var coords1 = calcXYctr(parseFloat(arpt[0]), parseFloat(arpt[1] - _trk))
            var coords2 = calcXYnoCtrPx(30, parseFloat(arpt[3] - _trk))
            attr(arptDepRwyL90, 'x1', coords1.x)
            attr(arptDepRwyL90, 'y1', coords1.y)
            attr(arptDepRwyL90, 'x2', coords1.x + coords2.x)
            attr(arptDepRwyL90, 'y2', coords1.y + coords2.y)
            attr(arptDepRwyL360, 'x1', coords1.x)
            attr(arptDepRwyL360, 'y1', coords1.y)
            attr(arptDepRwyL360, 'x2', coords1.x + coords2.x)
            attr(arptDepRwyL360, 'y2', coords1.y + coords2.y)
            excludedArpts.push(arpt[5])
        }
        if (p.gcNdArptArr && mainpanelEfisZoomSel > 40) {
            var arpt = p.gcNdArptArr.split(',')
            show(gArpt90, gArpt360, arptArrRwyL90, arptArrRwyL360)
            drawPoint(arpt[5] + 'x' + arpt[4], 'arpt', 7, parseFloat(arpt[0]), parseFloat(arpt[1] - _trk), arpt[5], arpt[4])
            var coords1 = calcXYctr(parseFloat(arpt[0]), parseFloat(arpt[1] - _trk))
            var coords2 = calcXYnoCtrPx(30, parseFloat(arpt[3] - _trk))
            attr(arptArrRwyL90, 'x1', coords1.x)
            attr(arptArrRwyL90, 'y1', coords1.y)
            attr(arptArrRwyL90, 'x2', coords1.x + coords2.x)
            attr(arptArrRwyL90, 'y2', coords1.y + coords2.y)
            attr(arptArrRwyL360, 'x1', coords1.x)
            attr(arptArrRwyL360, 'y1', coords1.y)
            attr(arptArrRwyL360, 'x2', coords1.x + coords2.x)
            attr(arptArrRwyL360, 'y2', coords1.y + coords2.y)
            excludedArpts.push(arpt[5])
        }

        if (arptActive == 1) {
            show(clStatusArpt, gArpt90, gArpt360)
            if (p.gcNdArptPoints) {
                var arpts = p.gcNdArptPoints.split('\n')
                // console.log(arpts)
                for (var i = 0; i < arpts.length; i++) {
                    var id = arpts[i].substr(0, 4)
                    if (excludedArpts.filter(_ => _ == id).length == 0) {
                        var dist = parseFloat(arpts[i].substr(4, 4))
                        var angl = parseFloat(arpts[i].substr(8, 5))
                        drawPoint(id, 'arpt', 1, dist, angl - _trk, id)
                    }
                }
            }
        }
        if (wptActive == 1 && mainpanelEfisZoomSel <= 40) {
            show(clStatusWpt, gWpt90, gWpt360)
            if (p.gcNdWptPoints) {
                var wpts = p.gcNdWptPoints.split('\n')
                // console.log(wpts)
                for (var i = 0; i < wpts.length; i++) {
                    var id = wpts[i].substr(0, 5)
                    var dist = parseFloat(wpts[i].substr(5, 4))
                    var angl = parseFloat(wpts[i].substr(9, 5))
                    drawPoint(id, 'wpt', 1, dist, angl - _trk, id)
                }
            }
        }
        if (staActive == 1) {
            show(clStatusSta, gSta90, gSta360)
            if (p.gcNdStaPoints) {
                var staPoints = p.gcNdStaPoints.split('\n')
                // console.log(staPoints)
                for (var i = 0; i < staPoints.length; i++) {
                    var id = staPoints[i].substr(0, 5)
                    if (tunedStas[id]) continue
                    var subtype = staPoints[i].substr(4, 1)
                    var dist = parseFloat(staPoints[i].substr(5, 4))
                    var angl = parseFloat(staPoints[i].substr(9, 5))
                    var text = staPoints[i].substr(14)
                    drawPoint(id, 'sta', subtype, dist, angl - _trk, text)
                }
            }
        }
        if (posActive == 1) {
            if (p.dataNav1Type == 3) {
                var angl = parseFloat(p.gcNdVor1Dir || 0)
                var dist = parseFloat(p.gcNdCaptNavDme || 0)
                var line = ctrActive == 1 ? posVor1360 : posVor190
                var text = ctrActive == 1 ? posVor1Text360 : posVor1Text90
                drawPosLine(dist, angl - _trk, 'R-' + ff(angl), line, text)
            }
            if (p.dataAdf1Type != 0) {
                var angl = parseFloat(p.gcNdAdf1Dir || 0)
                var dist = parseFloat(p.gcNdAdf1Dme || 0)
                var line = ctrActive == 1 ? posAdf1360 : posAdf190
                var text = ctrActive == 1 ? posAdf1Text360 : posAdf1Text90
                drawPosLine(dist, angl - _trk, 'R-' + ff(angl), line, text)
            }
            if (p.dataNav2Type == 3) {
                var angl = parseFloat(p.gcNdVor2Dir || 0)
                var dist = parseFloat(p.gcNdFoNavDme || 0)
                var line = ctrActive == 1 ? posVor2360 : posVor290
                var text = ctrActive == 1 ? posVor2Text360 : posVor2Text90
                drawPosLine(dist, angl - _trk, 'R-' + ff(angl), line, text)
            }
            if (p.dataAdf2Type != 0) {
                var angl = parseFloat(p.gcNdAdf2Dir || 0)
                var dist = parseFloat(p.gcNdAdf2Dme || 0)
                var line = ctrActive == 1 ? posAdf2360 : posAdf290
                var text = ctrActive == 1 ? posAdf2Text360 : posAdf2Text90
                drawPosLine(dist, angl - _trk, 'R-' + ff(angl), line, text)
            }
        }

        if (p.gcNdFixPoints) {
            show(gFixes90, gFixes360)
            // fix_name1,dist,angl,dist1/rad1,2,,abm.dist/abm.angl\n
            const fixes = p.gcNdFixPoints.split('\n')
            for (let i = 0; i < fixes.length; i++) {
                const fixParts = fixes[i].split(',')

                const id = fixParts[0]
                const dist = parseFloat(fixParts[1])
                const angl = parseFloat(fixParts[2])
                const coords = calcXYctr(dist, angl - _trk)
                drawPoint(id, 'fix', 0, dist, angl - _trk, id)

                for (let j = 3; j < 7; j++) {
                    if (fixParts[j] == '') {
                        continue
                    }
                    const angl0 = parseFloat(fixParts[j].split('/')[0])
                    const dist0 = parseFloat(fixParts[j].split('/')[1])
                    
                    if (j != 6 && !isNaN(dist0)) {
                        drawCircle('fix_circle_' + id + '_' + j, 'G', coords.x, coords.y, 
                            dist0 * (ctrActive == 1 ? 350 : 700) / mainpanelEfisZoomSel, '15 10')
                    }

                    let radCoords = null
                    if (j != 6 && !isNaN(angl0)) {
                        radCoords = calcXYnoCtr(5000, angl0 - _trk)
                    }
                    if (j == 6 && !isNaN(dist0) && !isNaN(angl0)) {
                        radCoords = calcXYnoCtr(dist0, angl0 - _trk)
                    }
                    if (radCoords) {
                        drawLine('fix_line_' + id + '_' + j, 'G', coords.x, coords.y, 
                            coords.x + radCoords.x, coords.y + radCoords.y, '25 10')
                    }
                }
            }
        }

        if (p.gcNdLegPoints) {
            show(gLegs90, gLegs360, gLegLines90, gLegLines360)
            const legs = p.gcNdLegPoints.split('\n')

            for (let i = 0; i < legs.length; i++) {
                const id = legs[i].split('@')[0]
                const name = id.substr(0, id.length - 1)
                const subtype = parseInt(id[id.length - 1])
                const leg = legs[i].split('@')[1]
                const dist = parseFloat(leg.substr(0, 4))
                const angl = parseFloat(leg.substr(4, 5))
                const alt = leg.substr(9, 5)
                const eta = leg.substr(14)
                drawPoint(id, 'leg', subtype, dist, angl - _trk, name, dataActive == 1 ? alt : undefined, dataActive == 1 ? eta : undefined)
            }
        }

        if (p.gcNdLegPaths) {
            show(gLegs90, gLegs360, gLegLines90, gLegLines360)
            const paths = p.gcNdLegPaths.split('\n')

            for (let i = 0; i < paths.length; i++) {
                const path = paths[i].split(',')
                const type = path[1] // a - arc, l - line
                const color = path[2] // m - magenta, W - dashed white, C - dashed cyan
                const id = 'legs_line_' + path[0] + '_' + type + '_' + color
                if (type == 'a') {
                    const dist0 = parseFloat(path[3]), angl0 = parseFloat(path[4])
                    const dist0x = parseFloat(path[5])
                    const angl1x = parseFloat(path[6]), angl2x = parseFloat(path[7])
                    const radius = parseFloat(path[8]) * (ctrActive == 1 ? 350 : 700) / mainpanelEfisZoomSel
                    const xy0 = calcXYctr(dist0, angl0 - _trk)
                    const xy1 = calcXYnoCtr(dist0x, angl1x - _trk)
                    xy1.x += xy0.x
                    xy1.y += xy0.y
                    const xy2 = calcXYnoCtr(dist0x, angl2x - _trk)
                    xy2.x += xy0.x
                    xy2.y += xy0.y
                    drawArcPath(id, color, xy1.x, xy1.y, radius, xy2.x, xy2.y, _180(angl2x - angl1x) > 0 ? 0 : 1)
                } else if (type == 'l') {
                    const dist1 = parseFloat(path[3]), angl1 = parseFloat(path[4])
                    const dist1x = parseFloat(path[5]), angl1x = parseFloat(path[6])
                    const xy1 = calcXYctr(dist1, angl1 - _trk)
                    if (dist1x > 0) {
                        const xy1x = calcXYnoCtr(dist1x, angl1x - _trk)
                        xy1.x += xy1x.x
                        xy1.y += xy1x.y
                    }
                    const dist2 = parseFloat(path[7]), angl2 = parseFloat(path[8])
                    const dist2x = parseFloat(path[9]), angl2x = parseFloat(path[10])
                    const xy2 = calcXYctr(dist2, angl2 - _trk)
                    if (dist2x > 0) {
                        const xy2x = calcXYnoCtr(dist2x, angl2x - _trk)
                        xy2.x += xy2x.x
                        xy2.y += xy2x.y
                    }
                    drawLine(id, color, xy1.x, xy1.y, xy2.x, xy2.y)
                }
            }
        }

        if (p.gcNdArptDep && mainpanelEfisZoomSel <= 40) {
            var dep = p.gcNdArptDep.split(',')

            var rwB1 = calcXYctr(dep[0], dep[1] - _trk)
            var rwB2 = calcXYnoCtr(14.2, dep[3] - _trk + 180)

            var rwA1 = calcXYnoCtr(dep[2], dep[3] - _trk)
            rwA1.x += rwB1.x
            rwA1.y += rwB1.y

            var rwL1 = calcXYnoCtrPx(7, dep[3] - _trk - 90)

            show(arptDepRwyL90, arptDepRwyR90, arptDepRwyB90, arptDepRwyA90, arptDepRwyT90)

            attr(arptDepRwyL90, 'x1', rwB1.x + rwL1.x)
            attr(arptDepRwyL90, 'y1', rwB1.y + rwL1.y)
            attr(arptDepRwyL90, 'x2', rwA1.x + rwL1.x)
            attr(arptDepRwyL90, 'y2', rwA1.y + rwL1.y)

            attr(arptDepRwyR90, 'x1', rwB1.x - rwL1.x)
            attr(arptDepRwyR90, 'y1', rwB1.y - rwL1.y)
            attr(arptDepRwyR90, 'x2', rwA1.x - rwL1.x)
            attr(arptDepRwyR90, 'y2', rwA1.y - rwL1.y)

            attr(arptDepRwyB90, 'x1', rwB1.x + rwB2.x)
            attr(arptDepRwyB90, 'y1', rwB1.y + rwB2.y)
            attr(arptDepRwyB90, 'x2', rwB1.x)
            attr(arptDepRwyB90, 'y2', rwB1.y)

            attr(arptDepRwyA90, 'x1', rwA1.x - rwB2.x)
            attr(arptDepRwyA90, 'y1', rwA1.y - rwB2.y)
            attr(arptDepRwyA90, 'x2', rwA1.x)
            attr(arptDepRwyA90, 'y2', rwA1.y)

            arptDepRwyT90.textContent = dep[4]
            attr(arptDepRwyT90, 'x', rwB1.x + 15)
            attr(arptDepRwyT90, 'y', rwB1.y + 20)

            show(arptDepRwyL360, arptDepRwyR360, arptDepRwyB360, arptDepRwyA360, arptDepRwyT360)

            attr(arptDepRwyL360, 'x1', rwB1.x + rwL1.x)
            attr(arptDepRwyL360, 'y1', rwB1.y + rwL1.y)
            attr(arptDepRwyL360, 'x2', rwA1.x + rwL1.x)
            attr(arptDepRwyL360, 'y2', rwA1.y + rwL1.y)

            attr(arptDepRwyR360, 'x1', rwB1.x - rwL1.x)
            attr(arptDepRwyR360, 'y1', rwB1.y - rwL1.y)
            attr(arptDepRwyR360, 'x2', rwA1.x - rwL1.x)
            attr(arptDepRwyR360, 'y2', rwA1.y - rwL1.y)

            attr(arptDepRwyB360, 'x1', rwB1.x + rwB2.x)
            attr(arptDepRwyB360, 'y1', rwB1.y + rwB2.y)
            attr(arptDepRwyB360, 'x2', rwB1.x)
            attr(arptDepRwyB360, 'y2', rwB1.y)

            attr(arptDepRwyA360, 'x1', rwA1.x - rwB2.x)
            attr(arptDepRwyA360, 'y1', rwA1.y - rwB2.y)
            attr(arptDepRwyA360, 'x2', rwA1.x)
            attr(arptDepRwyA360, 'y2', rwA1.y)

            arptDepRwyT360.textContent = dep[4]
            attr(arptDepRwyT360, 'x', rwB1.x + 15)
            attr(arptDepRwyT360, 'y', rwB1.y + 20)
        }

        if (p.gcNdArptArr && mainpanelEfisZoomSel <= 40) {
            var arr = p.gcNdArptArr.split(',')

            var rwB1 = calcXYctr(arr[0], arr[1] - _trk)
            var rwB2 = calcXYnoCtr(14.2, arr[3] - _trk + 180)

            var rwA1 = calcXYnoCtr(arr[2], arr[3] - _trk)
            rwA1.x += rwB1.x
            rwA1.y += rwB1.y

            var rwL1 = calcXYnoCtrPx(7, arr[3] - _trk - 90)

            show(arptArrRwyL90, arptArrRwyR90, arptArrRwyB90, arptArrRwyA90, arptArrRwyT90)

            attr(arptArrRwyL90, 'x1', rwB1.x + rwL1.x)
            attr(arptArrRwyL90, 'y1', rwB1.y + rwL1.y)
            attr(arptArrRwyL90, 'x2', rwA1.x + rwL1.x)
            attr(arptArrRwyL90, 'y2', rwA1.y + rwL1.y)

            attr(arptArrRwyR90, 'x1', rwB1.x - rwL1.x)
            attr(arptArrRwyR90, 'y1', rwB1.y - rwL1.y)
            attr(arptArrRwyR90, 'x2', rwA1.x - rwL1.x)
            attr(arptArrRwyR90, 'y2', rwA1.y - rwL1.y)

            attr(arptArrRwyB90, 'x1', rwB1.x + rwB2.x)
            attr(arptArrRwyB90, 'y1', rwB1.y + rwB2.y)
            attr(arptArrRwyB90, 'x2', rwB1.x)
            attr(arptArrRwyB90, 'y2', rwB1.y)

            attr(arptArrRwyA90, 'x1', rwA1.x - rwB2.x)
            attr(arptArrRwyA90, 'y1', rwA1.y - rwB2.y)
            attr(arptArrRwyA90, 'x2', rwA1.x)
            attr(arptArrRwyA90, 'y2', rwA1.y)

            arptArrRwyT90.textContent = arr[4]
            attr(arptArrRwyT90, 'x', rwB1.x + 15)
            attr(arptArrRwyT90, 'y', rwB1.y + 20)

            show(arptArrRwyL360, arptArrRwyR360, arptArrRwyB360, arptArrRwyA360, arptArrRwyT360)

            attr(arptArrRwyL360, 'x1', rwB1.x + rwL1.x)
            attr(arptArrRwyL360, 'y1', rwB1.y + rwL1.y)
            attr(arptArrRwyL360, 'x2', rwA1.x + rwL1.x)
            attr(arptArrRwyL360, 'y2', rwA1.y + rwL1.y)

            attr(arptArrRwyR360, 'x1', rwB1.x - rwL1.x)
            attr(arptArrRwyR360, 'y1', rwB1.y - rwL1.y)
            attr(arptArrRwyR360, 'x2', rwA1.x - rwL1.x)
            attr(arptArrRwyR360, 'y2', rwA1.y - rwL1.y)

            attr(arptArrRwyB360, 'x1', rwB1.x + rwB2.x)
            attr(arptArrRwyB360, 'y1', rwB1.y + rwB2.y)
            attr(arptArrRwyB360, 'x2', rwB1.x)
            attr(arptArrRwyB360, 'y2', rwB1.y)

            attr(arptArrRwyA360, 'x1', rwA1.x - rwB2.x)
            attr(arptArrRwyA360, 'y1', rwA1.y - rwB2.y)
            attr(arptArrRwyA360, 'x2', rwA1.x)
            attr(arptArrRwyA360, 'y2', rwA1.y)

            arptArrRwyT360.textContent = arr[4]
            attr(arptArrRwyT360, 'x', rwB1.x + 15)
            attr(arptArrRwyT360, 'y', rwB1.y + 20)
        }

        if (ctrActive == 1) {
        } else {
        }

        show(gBottomCenter)
        if (isCpt) {
            show(bcFmcLSrc)
        } else {
            show(bcFmcRSrc)
        }

        // top right
        show(gTopRight, trWpId, trEta, trWpDist, trWpDistVal, trWpDistLbl)
    }

    if (mainpanelEfisModeSel == 3) { // pln
        show(plan, planArcs, planLetters, planLabels, planLabel1, planLabel2, planLabel3, planLabel4)

        // top right
        show(gTopRight, trWpId, trEta, trWpDist, trWpDistVal, trWpDistLbl)
    }

    // apply all changes
    for (var i = 0; i < elems.length; i++) {
        if (elems[i].isShown) {
            if (elems[i].style.display != 'block') {
                elems[i].style.display = 'block'
            }
        } else {
            if (elems[i].style.display != 'none') {
                elems[i].style.display = 'none'
            }
        }
    }

    // delete all unused dynamic map elements
    for (const key in mapElems) {
        if (mapElems.hasOwnProperty(key) && !mapElems[key].isShown) {
            mapElems[key].remove()
            delete mapElems[key]
            // console.log('map rm')
        }
    }
}

function reg(id) {
    var elem = svg.getElementById(id)
    elems.push(elem)
    return elem
}

function show() {
    for (var i = 0; i < arguments.length; i++) {
        arguments[i].isShown = true
    }
}

function f(val) {
    if (val) {
        return parseFloat(val)
    } else {
        return 0.0
    }
}

function ff(val) {
    return f(val).toFixed()
}

function formatDegrees360(val) {
    const format = '000'
    let str = (f(val) % 360).toFixed()
    if (str == '360') str = '0'
    return (format + '' + str).substring(str.length);
}

function drawPoint(id, type, subtype, dist, angl, text, text2, text3) {
    if (mainpanelEfisZoomSel < dist) {
        return false
    }
    const distpx = dist * (ctrActive == 1 ? 350 : 700) / mainpanelEfisZoomSel
    if (type == 'leg' && distpx > (ctrActive == 1 ? 300 : 610)) {
        return false
    }
    var _x = Math.sin(Math.PI * angl / 180) * distpx
    var _y = -Math.cos(Math.PI * angl / 180) * distpx
    if (ctrActive == 1) {
        id = 'o_' + type + '_' + id
    } else {
        id = 'v_' + type + '_' + id
        if (_y > 100) {
            return false
        }
    }
    if (!mapElems[id]) {
        if (type == 'sta') {
            mapElems[id] = createStaPoint(subtype)
            if (ctrActive == 1) {
                gSta360.appendChild(mapElems[id])
            } else {
                gSta90.appendChild(mapElems[id])
            }
        } else if (type == 'arpt') {
            var circle = svg.createElementNS('http://www.w3.org/2000/svg', 'circle')
            circle.setAttribute('r', '15')
            circle.setAttribute('fill', 'none')
            circle.setAttribute('stroke', subtype == 7 ? 'white' : '#00bbff')
            circle.setAttribute('stroke-width', '3')
            mapElems[id] = circle
            if (ctrActive == 1) {
                gArpt360.appendChild(mapElems[id])
            } else {
                gArpt90.appendChild(mapElems[id])
            }
        } else if (type == 'wpt') {
            var wpt = svg.createElementNS('http://www.w3.org/2000/svg', 'use')
            wpt.setAttribute('href', '#wptBase')
            mapElems[id] = wpt
            if (ctrActive == 1) {
                gWpt360.appendChild(mapElems[id])
            } else {
                gWpt90.appendChild(mapElems[id])
            }
        } else if (type == 'leg') {
            var leg = svg.createElementNS('http://www.w3.org/2000/svg', 'use')
            leg.setAttribute('href', '#wptLeg')
            leg.setAttribute('stroke', subtype == 8 ? '#ff00ff' : 'white')
            mapElems[id] = leg
            if (ctrActive == 1) {
                gLegs360.appendChild(mapElems[id])
            } else {
                gLegs90.appendChild(mapElems[id])
            }
        } else if (type == 'fix') {
            var circle = svg.createElementNS('http://www.w3.org/2000/svg', 'circle')
            circle.setAttribute('r', '22')
            circle.setAttribute('fill', 'none')
            circle.setAttribute('stroke', '#00ff00')
            circle.setAttribute('stroke-width', '3')
            mapElems[id] = circle
            if (ctrActive == 1) {
                gFixes360.appendChild(mapElems[id])
            } else {
                gFixes90.appendChild(mapElems[id])
            }
        }
    }
    attr(mapElems[id], type == 'arpt' || type == 'fix' ? 'cx' : 'x', CtrX + _x)
    attr(mapElems[id], type == 'arpt' || type == 'fix' ? 'cy' : 'y', (ctrActive == 1 ? Ctr360Y : Ctr90Y) + _y)
    mapElems[id].isShown = true

    if (text) {
        id = id + '_text'
        if (!mapElems[id]) {
            mapElems[id] = createStaText(subtype, text)
            if (type == 'sta') {
                if (ctrActive == 1) {
                    gSta360.appendChild(mapElems[id])
                } else {
                    gSta90.appendChild(mapElems[id])
                }
            } else if (type == 'arpt') {
                if (ctrActive == 1) {
                    gArpt360.appendChild(mapElems[id])
                } else {
                    gArpt90.appendChild(mapElems[id])
                }
            } else if (type == 'wpt') {
                if (ctrActive == 1) {
                    gWpt360.appendChild(mapElems[id])
                } else {
                    gWpt90.appendChild(mapElems[id])
                }
            } else if (type == 'leg') {
                if (ctrActive == 1) {
                    gLegs360.appendChild(mapElems[id])
                } else {
                    gLegs90.appendChild(mapElems[id])
                }
            } else if (type == 'fix') {
                if (ctrActive == 1) {
                    gFixes360.appendChild(mapElems[id])
                } else {
                    gFixes90.appendChild(mapElems[id])
                }
            }
        }
        attr(mapElems[id], 'x', CtrX + 15 + _x)
        attr(mapElems[id], 'y', (ctrActive == 1 ? Ctr360Y : Ctr90Y) + 25 + _y)
        mapElems[id].isShown = true
    }

    if (text2) {
        id = id + '_text2'
        if (!mapElems[id]) {
            mapElems[id] = createStaText(subtype, text2)
            if (type == 'leg') {
                if (ctrActive == 1) {
                    gLegs360.appendChild(mapElems[id])
                } else {
                    gLegs90.appendChild(mapElems[id])
                }
            } else if (type == 'arpt') {
                if (ctrActive == 1) {
                    gArpt360.appendChild(mapElems[id])
                } else {
                    gArpt90.appendChild(mapElems[id])
                }
            }
        }
        attr(mapElems[id], 'x', CtrX + 15 + _x)
        attr(mapElems[id], 'y', (ctrActive == 1 ? Ctr360Y : Ctr90Y) + 50 + _y)
        mapElems[id].isShown = true
    }

    if (text3) {
        id = id + '_text3'
        if (!mapElems[id]) {
            mapElems[id] = createStaText(subtype, text3)
            if (type == 'leg') {
                if (ctrActive == 1) {
                    gLegs360.appendChild(mapElems[id])
                } else {
                    gLegs90.appendChild(mapElems[id])
                }
            }
        }
        attr(mapElems[id], 'x', CtrX + 15 + _x)
        attr(mapElems[id], 'y', (ctrActive == 1 ? Ctr360Y : Ctr90Y) + 75 + _y)
        mapElems[id].isShown = true
    }

    return true
}

function drawTunedSta(sta, track, vorCrs, vorCrsText) {
    // draw station
    var id = sta[0].substr(0, 5)
    var subtype = parseInt(sta[0].substr(4, 1))
    var dist = parseFloat(sta[0].substr(5, 4))
    var angl = parseFloat(sta[0].substr(9, 5))
    var text = sta[0].substr(14)
    var id1 = sta[0].substr(0, 4) + '' + (subtype + 1)
    var staShown = drawPoint(id1, 'sta', subtype + 1, dist, angl - track, text)
    tunedStas[id] = true
    // draw line (course)
    if (sta[1].substr(6, 5) != '-----') {
        show(vorCrs)
        var ang1 = parseFloat(sta[1].substr(6, 5)) - track
        var ang2 = parseFloat(sta[1].substr(11, 5)) - track
        var coords1 = calcXY(mainpanelEfisZoomSel, ang1)
        attr(vorCrs, 'x1', coords1.x)
        attr(vorCrs, 'y1', coords1.y)
        var coords2 = calcXY(mainpanelEfisZoomSel, ang2)
        attr(vorCrs, 'x2', coords2.x)
        attr(vorCrs, 'y2', coords2.y)
        // draw text
        if (staShown) {
            show(vorCrsText)
            var angT = parseInt(sta[1].substr(0, 3)) - track
            var coordsT = calcXY(dist, angl - track)
            attr(vorCrsText, 'x', coordsT.x)
            attr(vorCrsText, 'y', coordsT.y - 7)
            if (_180(angT) > 0) {
                angT -= 90
                vorCrsText.textContent = sta[1].substr(3, 3) + '\u00A0\u00A0\u00A0\u00A0\u00A0\u00A0\u00A0\u00A0\u00A0\u00A0' + sta[1].substr(0, 3)
            } else {
                angT += 90
                vorCrsText.textContent = sta[1].substr(0, 3) + '\u00A0\u00A0\u00A0\u00A0\u00A0\u00A0\u00A0\u00A0\u00A0\u00A0' + sta[1].substr(3, 3)
            }
            attr(vorCrsText, 'transform', 'rotate(' + angT + ' ' + coordsT.x + ' ' + coordsT.y + ')')
        }
    }
}

function drawPosLine(dist, angl, label, lineElem, textElem) {
    var coords = calcXY(dist, angl)
    attr(lineElem, 'x2', coords.x)
    attr(lineElem, 'y2', coords.y)
    if (dist > mainpanelEfisZoomSel) dist = mainpanelEfisZoomSel
    var dist2 = dist / 2
    var coordsT = calcXY(dist2, angl)
    attr(textElem, 'x', coordsT.x)
    attr(textElem, 'y', coordsT.y - 7)
    textElem.textContent = label
    angl = _180(angl) > 0 ? angl - 90 : angl + 90
    attr(textElem, 'transform', 'rotate(' + angl + ' ' + coordsT.x + ' ' + coordsT.y + ')')
    show(lineElem, textElem)
}

function drawLine(id, color, x1, y1, x2, y2, dasharray) {
    if (ctrActive == 1) {
        id = 'o_' + id
    } else {
        id = 'v_' + id
    }
    if (!mapElems[id]) {
        const line = svg.createElementNS('http://www.w3.org/2000/svg', 'line')
        applyLineStyle(line, color, dasharray)
        mapElems[id] = line
        if (ctrActive == 1) {
            if (id.indexOf('o_fix_') === 0) {
                gFixes360.appendChild(mapElems[id])
            } else {
                gLegLines360.appendChild(mapElems[id])
            }
        } else {
            if (id.indexOf('v_fix_') === 0) {
                gFixes90.appendChild(mapElems[id])
            } else {
                gLegLines90.appendChild(mapElems[id])
            }
        }
    }
    attr(mapElems[id], 'x1', x1)
    attr(mapElems[id], 'y1', y1)
    attr(mapElems[id], 'x2', x2)
    attr(mapElems[id], 'y2', y2)
    mapElems[id].isShown = true
}

function drawArcPath(id, color, x1, y1, radius, x2, y2, sweep) {
    if (ctrActive == 1) {
        id = 'o_' + id
    } else {
        id = 'v_' + id
    }
    if (!mapElems[id]) {
        const path = svg.createElementNS('http://www.w3.org/2000/svg', 'path')
        path.setAttribute('fill', 'none')
        applyLineStyle(path, color)
        mapElems[id] = path
        if (ctrActive == 1) {
            gLegLines360.appendChild(mapElems[id])
        } else {
            gLegLines90.appendChild(mapElems[id])
        }
    }
    const d = ['M', x1, y1, 'A', radius, radius, 0, 0, sweep, x2, y2].join(' ')
    attr(mapElems[id], 'd', d)
    mapElems[id].isShown = true
}

function drawCircle(id, color, cx, cy, radius, dasharray) {
    if (ctrActive == 1) {
        id = 'o_' + id
    } else {
        id = 'v_' + id
    }
    if (!mapElems[id]) {
        var circle = svg.createElementNS('http://www.w3.org/2000/svg', 'circle')
        circle.setAttribute('fill', 'none')
        applyLineStyle(circle, color, dasharray)
        mapElems[id] = circle
        if (ctrActive == 1) {
            if (id.indexOf('o_fix_') === 0) {
                gFixes360.appendChild(mapElems[id])
            } else {
                gLegLines360.appendChild(mapElems[id])
            }
        } else {
            if (id.indexOf('v_fix_') === 0) {
                gFixes90.appendChild(mapElems[id])
            } else {
                gLegLines90.appendChild(mapElems[id])
            }
        }
    }
    attr(mapElems[id], 'r', radius)
    attr(mapElems[id], 'cx', cx)
    attr(mapElems[id], 'cy', cy)
    mapElems[id].isShown = true
}

function calcXY(dist, angl) {
    if (dist > mainpanelEfisZoomSel) dist = mainpanelEfisZoomSel
    var _x = Math.sin(Math.PI * angl / 180) * dist * (ctrActive == 1 ? 350 : 700) / mainpanelEfisZoomSel
    var _y = -Math.cos(Math.PI * angl / 180) * dist * (ctrActive == 1 ? 350 : 700) / mainpanelEfisZoomSel
    return { x: CtrX + _x, y: (ctrActive == 1 ? Ctr360Y : Ctr90Y) + _y }
}

function calcXYctr(dist, angl) {
    var _x = Math.sin(Math.PI * angl / 180) * dist * (ctrActive == 1 ? 350 : 700) / mainpanelEfisZoomSel
    var _y = -Math.cos(Math.PI * angl / 180) * dist * (ctrActive == 1 ? 350 : 700) / mainpanelEfisZoomSel
    return { x: CtrX + _x, y: (ctrActive == 1 ? Ctr360Y : Ctr90Y) + _y }
}

function calcXYnoCtr(dist, angl) {
    var _x = Math.sin(Math.PI * angl / 180) * dist * (ctrActive == 1 ? 350 : 700) / mainpanelEfisZoomSel
    var _y = -Math.cos(Math.PI * angl / 180) * dist * (ctrActive == 1 ? 350 : 700) / mainpanelEfisZoomSel
    return { x: _x, y: _y }
}

function calcXYnoCtrPx(distPx, angl) {
    var _x = Math.sin(Math.PI * angl / 180) * distPx
    var _y = -Math.cos(Math.PI * angl / 180) * distPx
    return { x: _x, y: _y }
}

function createStaPoint(type) {
    var use = svg.createElementNS('http://www.w3.org/2000/svg', 'use')
    if (type == 1 || type == 2) {
        use.setAttribute('href', '#staVorBase')
    } else if (type == 3 || type == 4) {
        use.setAttribute('href', '#staDmeBase')
    } else {
        use.setAttribute('href', '#staVorDmeBase')
    }
    use.setAttribute('stroke', type % 2 == 1 ? '#00bbff' : '#00ff00')
    return use
}

function createStaText(type, val) {
    var text = svg.createElementNS('http://www.w3.org/2000/svg', 'text')
    text.setAttribute('font-size', '34')
    text.setAttribute('font-family', "'DreamAero737'")
    if (type == 7) {
        text.setAttribute('fill', 'white')
    } else if (type == 8) {
        text.setAttribute('fill', '#ff00ff')
    } else {
        text.setAttribute('fill', type % 2 == 1 ? '#00bbff' : '#00ff00')
    }
    text.textContent = val
    return text
}

function applyLineStyle(elem, color, dasharray) {
    if (color.toLowerCase() == 'w') {
        elem.setAttribute('stroke', 'white')
    } else if (color.toLowerCase() == 'c') {
        elem.setAttribute('stroke', 'cyan')
    } else if (color.toLowerCase() == 'g') { // green/lime
        elem.setAttribute('stroke', '#00ff00')
    } else {
        elem.setAttribute('stroke', 'magenta')
    }
    if (color.toLowerCase() != color) {
        if (dasharray) {
            elem.setAttribute('stroke-dasharray', dasharray)
        } else {
            elem.setAttribute('stroke-dasharray', '30 15')
        }
    }
    if (color.toLowerCase() == 'w' || color.toLowerCase() == 'g') {
        elem.setAttribute('stroke-width', 3)
    } else {
        elem.setAttribute('stroke-width', 4)
    }
}

function _180(val) {
    val = val % 360
    if (val > 180) val -= 360
    if (val <= -180) val += 360
    return val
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

function attr(elem, name, val) {
    if (elem['_prev_' + name] != val) {
        elem.setAttribute(name, val)
        elem['_prev_' + name] = val
    }
}
  return module.exports;
})();

// ---------------- eng ----------------
window.B738Logic.eng = (function () {
  var module = { exports: {} };
  var exports = module.exports;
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
  return module.exports;
})();

// ---------------- seceng ----------------
window.B738Logic.seceng = (function () {
  var module = { exports: {} };
  var exports = module.exports;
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
  return module.exports;
})();

// ---------------- sys ----------------
window.B738Logic.sys = (function () {
  var module = { exports: {} };
  var exports = module.exports;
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
  return module.exports;
})();
