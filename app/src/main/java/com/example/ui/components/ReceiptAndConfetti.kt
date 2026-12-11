package com.example.ui.components

import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.CubicBezierEasing
import androidx.compose.animation.core.tween
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.EmojiEvents
import androidx.compose.material.icons.filled.Print
import androidx.compose.material.icons.filled.ReceiptLong
import androidx.compose.material.icons.filled.Refresh
import androidx.compose.material.icons.filled.Share
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.drawscope.rotate
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.TextMeasurer
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.drawText
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.rememberTextMeasurer
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.window.Dialog
import com.example.i18n.t
import com.example.i18n.winnerReceiptWhatsAppText
import com.example.model.*
import com.example.ui.theme.*
import com.example.util.printReceiptPdf
import com.example.util.shareTextToWhatsAppOrChooser
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch
import kotlin.math.cos
import kotlin.math.sin
import kotlin.random.Random

@Composable
fun SpinWheelWidget(
    lang: String,
    members: List<BcMember>,
    allCount: Int,
    onResult: (BcMember) -> Unit,
) {
    val scope = rememberCoroutineScope()
    val rotation = remember { Animatable(0f) }
    var spinning by remember { mutableStateOf(false) }
    val textMeasurer = rememberTextMeasurer()

    val n = members.size
    val seg = if (n > 0) 360f / n else 360f

    Column(
        modifier = Modifier.fillMaxWidth(),
        horizontalAlignment = Alignment.CenterHorizontally,
    ) {
        Box(
            modifier = Modifier
                .size(270.dp)
                .padding(top = 10.dp),
            contentAlignment = Alignment.Center,
        ) {
            Canvas(modifier = Modifier.size(256.dp)) {
                val radius = size.minDimension / 2f
                val center = Offset(size.width / 2f, size.height / 2f)

                if (n == 0) {
                    drawCircle(color = EmeraldAccent, radius = radius)
                } else {
                    rotate(degrees = rotation.value, pivot = center) {
                        for (i in 0 until n) {
                            val startAngle = -90f + i * seg
                            val color = if (i % 2 == 0) EmeraldReceipt else EmeraldSuccess
                            drawArc(
                                color = color,
                                startAngle = startAngle,
                                sweepAngle = seg,
                                useCenter = true,
                                topLeft = Offset.Zero,
                                size = size,
                            )
                            val midAngleDeg = startAngle + seg / 2f
                            val midRad = Math.toRadians(midAngleDeg.toDouble())
                            val labelDist = radius * 0.62f
                            val lx = center.x + (labelDist * cos(midRad)).toFloat()
                            val ly = center.y + (labelDist * sin(midRad)).toFloat()

                            val rawName = members[i].name
                            val label = if (rawName.length > 8) rawName.take(7) + "…" else rawName
                            val measured = textMeasurer.measure(
                                text = label,
                                style = TextStyle(
                                    color = Color.White,
                                    fontSize = if (n > 12) 10.sp else 12.sp,
                                    fontWeight = FontWeight.Bold,
                                ),
                            )
                            rotate(degrees = midAngleDeg + 90f, pivot = Offset(lx, ly)) {
                                drawText(
                                    textLayoutResult = measured,
                                    topLeft = Offset(
                                        lx - measured.size.width / 2f,
                                        ly - measured.size.height / 2f,
                                    ),
                                )
                            }
                        }
                    }
                    // Outer ring border
                    drawCircle(
                        color = Color.White,
                        radius = radius - 3f,
                        style = androidx.compose.ui.graphics.drawscope.Stroke(width = 8f),
                    )
                }
            }

            // Center hub
            Surface(
                shape = CircleShape,
                color = Color.White,
                border = BorderStroke(3.dp, Color(0xFFF59E0B)),
                shadowElevation = 4.dp,
                modifier = Modifier.size(56.dp),
            ) {
                Box(contentAlignment = Alignment.Center) {
                    Text(
                        text = if (lang == "en") "Draw" else "BC",
                        fontWeight = FontWeight.ExtraBold,
                        color = EmeraldReceipt,
                        fontSize = 16.sp,
                    )
                }
            }

            // Top pointer
            Text(
                text = "▼",
                color = SemanticRed,
                fontSize = 22.sp,
                modifier = Modifier.align(Alignment.TopCenter).offset(y = (-8).dp),
            )
        }

        Spacer(Modifier.height(10.dp))
        Text(
            text = "${t(lang, "members")}: $n / $allCount · ${t(lang, "spinWheel")}",
            style = MaterialTheme.typography.bodyMedium,
            color = TextMuted,
        )
        Spacer(Modifier.height(10.dp))

        Button(
            onClick = {
                if (spinning || n < 2) return@Button
                val idx = Random.nextInt(n)
                val winner = members[idx]
                val centerDeg = idx * seg + seg / 2f
                val current = ((rotation.value % 360f) + 360f) % 360f
                val delta = ((360f - centerDeg - current) % 360f + 360f) % 360f
                val target = rotation.value + 5f * 360f + delta

                spinning = true
                scope.launch {
                    rotation.animateTo(
                        targetValue = target,
                        animationSpec = tween(
                            durationMillis = 4000,
                            easing = CubicBezierEasing(0.15f, 0.9f, 0.1f, 1f),
                        ),
                    )
                    spinning = false
                    onResult(winner)
                }
            },
            enabled = !spinning && n >= 2,
            colors = ButtonDefaults.buttonColors(containerColor = IndigoPrimary, contentColor = Color.White),
            shape = RoundedCornerShape(12.dp),
            modifier = Modifier.fillMaxWidth().height(48.dp).testTag("spin_wheel_btn"),
        ) {
            if (!spinning) {
                Icon(Icons.Filled.Refresh, contentDescription = null, modifier = Modifier.size(18.dp))
                Spacer(Modifier.width(6.dp))
            }
            Text(
                text = if (spinning) t(lang, "spinning") else t(lang, "spin"),
                fontWeight = FontWeight.Bold,
            )
        }
    }
}

@Composable
fun ConfettiOverlay(modifier: Modifier = Modifier) {
    val progress = remember { Animatable(0f) }
    val particles = remember {
        val colors = listOf(IndigoPrimary, EmeraldSuccess, Color(0xFFF59E0B), Color.White, Color(0xFFFBBF24))
        List(100) { i ->
            QuadConfetti(
                xFrac = Random.nextFloat(),
                yStart = -0.1f - Random.nextFloat() * 0.35f,
                vx = (-0.15f + Random.nextFloat() * 0.3f),
                vy = 0.8f + Random.nextFloat() * 0.7f,
                sizeDp = 7f + Random.nextFloat() * 7f,
                color = colors[i % colors.size],
            )
        }
    }

    LaunchedEffect(Unit) {
        progress.animateTo(1f, animationSpec = tween(durationMillis = 3600))
    }

    if (progress.value < 1f) {
        Canvas(modifier = modifier.fillMaxSize()) {
            val t = progress.value
            particles.forEach { p ->
                val x = (p.xFrac + p.vx * t) * size.width
                val y = (p.yStart + p.vy * t * 1.4f) * size.height
                if (y in -40f..(size.height + 40f)) {
                    drawRect(
                        color = p.color,
                        topLeft = Offset(x, y),
                        size = Size(p.sizeDp.dp.toPx(), (p.sizeDp * 1.3f).dp.toPx()),
                    )
                }
            }
        }
    }
}

private data class QuadConfetti(
    val xFrac: Float,
    val yStart: Float,
    val vx: Float,
    val vy: Float,
    val sizeDp: Float,
    val color: Color,
)

@Composable
fun WinnerPopupDialog(
    lang: String,
    state: AppState,
    bc: Committee,
    winner: BcMember,
    month: String,
    onClose: () -> Unit,
) {
    val context = LocalContext.current
    val cur = state.settings.currency
    var showReceipt by remember { mutableStateOf(false) }

    if (showReceipt) {
        ReceiptModalDialog(
            lang = lang,
            state = state,
            bc = bc,
            member = winner,
            month = month,
            kind = "winner",
            onClose = { showReceipt = false },
        )
        return
    }

    Dialog(onDismissRequest = onClose) {
        Box(modifier = Modifier.fillMaxWidth()) {
            Surface(
                shape = RoundedCornerShape(20.dp),
                color = Color.White,
                shadowElevation = 12.dp,
                modifier = Modifier.fillMaxWidth(),
            ) {
                Column(
                    modifier = Modifier.padding(24.dp),
                    horizontalAlignment = Alignment.CenterHorizontally,
                ) {
                    Icon(
                        imageVector = Icons.Filled.EmojiEvents,
                        contentDescription = t(lang, "winnerCongrats"),
                        tint = Color(0xFFD97706),
                        modifier = Modifier.size(48.dp),
                    )
                    Spacer(Modifier.height(6.dp))
                    Text(
                        text = t(lang, "winnerCongrats"),
                        fontSize = 22.sp,
                        fontWeight = FontWeight.ExtraBold,
                        color = EmeraldReceipt,
                    )
                    Spacer(Modifier.height(6.dp))
                    Text(
                        text = winner.name,
                        fontSize = 24.sp,
                        fontWeight = FontWeight.ExtraBold,
                        color = TextDark,
                    )
                    Text(
                        text = "${bc.name} · ${monthLabel(month, lang)}",
                        fontSize = 13.sp,
                        color = TextMuted,
                    )
                    Spacer(Modifier.height(10.dp))
                    Text(
                        text = fmtMoney(bcPot(bc), cur),
                        fontSize = 30.sp,
                        fontWeight = FontWeight.ExtraBold,
                        color = EmeraldReceipt,
                    )
                    Text(
                        text = t(lang, "amountReceived"),
                        fontSize = 13.sp,
                        color = TextMuted,
                    )
                    Spacer(Modifier.height(16.dp))
                    Button(
                        onClick = {
                            shareTextToWhatsAppOrChooser(
                                context,
                                winnerReceiptWhatsAppText(lang, state, bc, winner, month),
                            )
                        },
                        colors = ButtonDefaults.buttonColors(containerColor = IndigoPrimary, contentColor = Color.White),
                        shape = RoundedCornerShape(12.dp),
                        modifier = Modifier.fillMaxWidth().height(48.dp),
                    ) {
                        Text(t(lang, "shareWinner"), fontWeight = FontWeight.Bold)
                    }
                    Spacer(Modifier.height(8.dp))
                    Button(
                        onClick = { showReceipt = true },
                        colors = ButtonDefaults.buttonColors(containerColor = MutedCardBg, contentColor = EmeraldReceipt),
                        shape = RoundedCornerShape(12.dp),
                        modifier = Modifier.fillMaxWidth().height(48.dp),
                    ) {
                        Icon(Icons.Filled.ReceiptLong, contentDescription = null, modifier = Modifier.size(18.dp))
                        Spacer(Modifier.width(6.dp))
                        Text(t(lang, "viewReceipt"), fontWeight = FontWeight.Bold)
                    }
                    Spacer(Modifier.height(8.dp))
                    TextButton(
                        onClick = onClose,
                        modifier = Modifier.fillMaxWidth().height(48.dp),
                    ) {
                        Text(t(lang, "close"), color = TextMuted, fontWeight = FontWeight.Bold)
                    }
                }
            }
            ConfettiOverlay(modifier = Modifier.matchParentSize())
        }
    }
}

@Composable
fun ReceiptModalDialog(
    lang: String,
    state: AppState,
    bc: Committee,
    member: BcMember,
    month: String,
    kind: String,
    onClose: () -> Unit,
) {
    val context = LocalContext.current
    val receipt = remember(state.settings.currency, bc, member, month, kind) {
        buildReceiptData(state.settings.currency, bc, member, month, kind)
    }
    val isWinner = receipt.kind == "winner"

    Dialog(onDismissRequest = onClose) {
        Surface(
            shape = RoundedCornerShape(16.dp),
            color = Color(0xFFF4F7F6),
            shadowElevation = 10.dp,
            modifier = Modifier.widthIn(max = 320.dp).fillMaxWidth(),
        ) {
            Column(
                modifier = Modifier.padding(18.dp),
                horizontalAlignment = Alignment.CenterHorizontally,
            ) {
                Surface(
                    shape = RoundedCornerShape(12.dp),
                    color = EmeraldReceipt,
                    modifier = Modifier.fillMaxWidth(),
                ) {
                    Column(
                        modifier = Modifier.padding(18.dp),
                        horizontalAlignment = Alignment.CenterHorizontally,
                    ) {
                        Text(
                            text = APP_NAME,
                            color = Color.White,
                            fontSize = 19.sp,
                            fontWeight = FontWeight.ExtraBold,
                        )
                        Text(
                            text = if (isWinner) t(lang, "bcReceived") else t(lang, "receiptPayment"),
                            color = Color.White.copy(alpha = 0.9f),
                            fontSize = 13.sp,
                        )
                        HorizontalDivider(
                            color = Color.White.copy(alpha = 0.3f),
                            modifier = Modifier.padding(vertical = 12.dp),
                        )
                        Text(
                            text = "${t(lang, "memberName")}: ${receipt.memberName}",
                            color = Color.White,
                            fontWeight = FontWeight.Bold,
                            fontSize = 15.sp,
                            textAlign = TextAlign.Center,
                        )
                        Spacer(Modifier.height(4.dp))
                        Text(
                            text = "${t(lang, "committeeName")}: ${receipt.committeeName}",
                            color = Color.White,
                            fontSize = 12.sp,
                        )
                        Text(
                            text = "${t(lang, "receiptMonth")}: ${monthLabel(receipt.month, lang)}",
                            color = Color.White,
                            fontSize = 12.sp,
                        )
                        Text(
                            text = "${t(lang, "date")}: ${fmtDate(receipt.date)}",
                            color = Color.White,
                            fontSize = 12.sp,
                        )
                        Spacer(Modifier.height(14.dp))
                        Surface(
                            shape = RoundedCornerShape(8.dp),
                            color = Color.White,
                            modifier = Modifier.fillMaxWidth(),
                        ) {
                            Text(
                                text = receipt.amountText,
                                color = EmeraldSuccess,
                                fontSize = 26.sp,
                                fontWeight = FontWeight.ExtraBold,
                                textAlign = TextAlign.Center,
                                modifier = Modifier.padding(vertical = 10.dp, horizontal = 8.dp),
                            )
                        }
                        Spacer(Modifier.height(12.dp))
                        Text(
                            text = "${t(lang, "receiptStatus")}: ${
                                if (isWinner) t(lang, "bcReceived") else t(lang, "paidSuccessfully")
                            }".uppercase(),
                            color = Color.White,
                            fontSize = 11.sp,
                            fontWeight = FontWeight.Bold,
                            letterSpacing = 0.8.sp,
                            textAlign = TextAlign.Center,
                        )
                        Spacer(Modifier.height(6.dp))
                        Text(
                            text = "${t(lang, "remainingBalance")}: ${receipt.remainingBalanceText}",
                            color = Color.White,
                            fontSize = 12.sp,
                        )
                    }
                }

                Spacer(Modifier.height(14.dp))
                Button(
                    onClick = { printReceiptPdf(context, lang, receipt) },
                    colors = ButtonDefaults.buttonColors(containerColor = EmeraldSuccess, contentColor = Color.White),
                    shape = RoundedCornerShape(10.dp),
                    modifier = Modifier.fillMaxWidth().height(48.dp).testTag("receipt_print_btn"),
                ) {
                    Icon(Icons.Filled.Print, contentDescription = null, modifier = Modifier.size(18.dp))
                    Spacer(Modifier.width(6.dp))
                    Text(t(lang, "printSavePdf"), fontWeight = FontWeight.Bold)
                }
                Spacer(Modifier.height(8.dp))
                Button(
                    onClick = {
                        shareTextToWhatsAppOrChooser(context, receiptWhatsAppText(receipt))
                    },
                    colors = ButtonDefaults.buttonColors(containerColor = WhatsAppGreen, contentColor = Color.White),
                    shape = RoundedCornerShape(10.dp),
                    modifier = Modifier.fillMaxWidth().height(48.dp).testTag("receipt_whatsapp_btn"),
                ) {
                    Icon(Icons.Filled.Share, contentDescription = null, modifier = Modifier.size(18.dp))
                    Spacer(Modifier.width(6.dp))
                    Text(t(lang, "whatsappShare"), fontWeight = FontWeight.Bold)
                }
                Spacer(Modifier.height(6.dp))
                TextButton(
                    onClick = onClose,
                    modifier = Modifier.fillMaxWidth().height(48.dp),
                ) {
                    Text(t(lang, "close"), color = TextMuted, fontWeight = FontWeight.Bold)
                }
            }
        }
    }
}
