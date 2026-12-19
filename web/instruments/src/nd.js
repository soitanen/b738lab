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