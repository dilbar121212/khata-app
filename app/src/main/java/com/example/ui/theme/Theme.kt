package com.example.ui.theme

import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Shapes
import androidx.compose.material3.Typography
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.Font
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.R

// Brand & FinTech Palette (preserved from v3.0.4 Easy Khata-inspired design)
val CharcoalHeader = Color(0xFF1C1C1E)
val IndigoPrimary = Color(0xFF635BFF)
val IndigoSoftBg = Color(0xFFEEF2FF)
val SoftCanvas = Color(0xFFF8F9FA)
val CardWhite = Color(0xFFFFFFFF)
val CardBorder = Color(0xFFEAECEF)
val TextDark = Color(0xFF12312E)
val TextMuted = Color(0xFF6B7280)

val EmeraldDeep = Color(0xFF065F46)
val EmeraldReceipt = Color(0xFF0D5C46)
val EmeraldAccent = Color(0xFF047857)
val EmeraldSuccess = Color(0xFF10B981)
val EmeraldChipBg = Color(0xFFD1FAE5)

val RoseCardBg = Color(0xFFFFF1F2)
val MintCardBg = Color(0xFFECFDF5)
val SemanticRed = Color(0xFFDC2626)
val RedSoftBg = Color(0xFFFEE2E2)
val DangerGhostBg = Color(0xFFFDECEC)
val DangerText = Color(0xFFB91C1C)
val AmberBadgeBg = Color(0xFFFEF3C7)
val AmberText = Color(0xFF92400E)
val WhatsAppGreen = Color(0xFF25D366)
val MutedCardBg = Color(0xFFE7EFED)

val PlusJakartaFamily = FontFamily(
    Font(R.font.plus_jakarta_sans, FontWeight.Normal),
    Font(R.font.plus_jakarta_sans, FontWeight.Medium),
    Font(R.font.plus_jakarta_sans, FontWeight.SemiBold),
    Font(R.font.plus_jakarta_sans, FontWeight.Bold),
    Font(R.font.plus_jakarta_sans, FontWeight.ExtraBold),
)

val NotoArabicFamily = FontFamily(
    Font(R.font.noto_sans_arabic, FontWeight.Normal),
    Font(R.font.noto_sans_arabic, FontWeight.Medium),
    Font(R.font.noto_sans_arabic, FontWeight.SemiBold),
    Font(R.font.noto_sans_arabic, FontWeight.Bold),
)

private val HisabLightColors = lightColorScheme(
    primary = IndigoPrimary,
    onPrimary = Color.White,
    primaryContainer = IndigoSoftBg,
    onPrimaryContainer = IndigoPrimary,
    secondary = EmeraldAccent,
    onSecondary = Color.White,
    secondaryContainer = EmeraldChipBg,
    onSecondaryContainer = EmeraldDeep,
    tertiary = EmeraldSuccess,
    onTertiary = Color.White,
    background = SoftCanvas,
    onBackground = TextDark,
    surface = CardWhite,
    onSurface = TextDark,
    surfaceVariant = MutedCardBg,
    onSurfaceVariant = TextMuted,
    error = SemanticRed,
    onError = Color.White,
    outline = CardBorder,
)

fun hisabTypography(isUrdu: Boolean): Typography {
    val family = if (isUrdu) NotoArabicFamily else PlusJakartaFamily
    val lhScale = if (isUrdu) 1.25f else 1.0f
    return Typography(
        headlineMedium = TextStyle(
            fontFamily = family,
            fontWeight = FontWeight.ExtraBold,
            fontSize = 24.sp,
            lineHeight = (30 * lhScale).sp,
        ),
        titleLarge = TextStyle(
            fontFamily = family,
            fontWeight = FontWeight.ExtraBold,
            fontSize = 20.sp,
            lineHeight = (26 * lhScale).sp,
        ),
        titleMedium = TextStyle(
            fontFamily = family,
            fontWeight = FontWeight.Bold,
            fontSize = 16.sp,
            lineHeight = (22 * lhScale).sp,
        ),
        bodyLarge = TextStyle(
            fontFamily = family,
            fontWeight = FontWeight.Normal,
            fontSize = 15.sp,
            lineHeight = (22 * lhScale).sp,
        ),
        bodyMedium = TextStyle(
            fontFamily = family,
            fontWeight = FontWeight.Normal,
            fontSize = 13.sp,
            lineHeight = (19 * lhScale).sp,
        ),
        labelLarge = TextStyle(
            fontFamily = family,
            fontWeight = FontWeight.Bold,
            fontSize = 14.sp,
            lineHeight = (20 * lhScale).sp,
        ),
        labelSmall = TextStyle(
            fontFamily = family,
            fontWeight = FontWeight.SemiBold,
            fontSize = 11.sp,
            lineHeight = (15 * lhScale).sp,
        ),
    )
}

val HisabShapes = Shapes(
    small = RoundedCornerShape(10.dp),
    medium = RoundedCornerShape(16.dp),
    large = RoundedCornerShape(24.dp),
)

@Composable
fun HisabKhataTheme(
    isUrdu: Boolean = false,
    content: @Composable () -> Unit,
) {
    MaterialTheme(
        colorScheme = HisabLightColors,
        typography = hisabTypography(isUrdu),
        shapes = HisabShapes,
        content = content,
    )
}
