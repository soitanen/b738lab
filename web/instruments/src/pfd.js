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