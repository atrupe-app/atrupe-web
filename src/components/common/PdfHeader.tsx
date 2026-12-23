'use client'

// Component
import { Text, View, StyleSheet, Image as PDFImage } from '@react-pdf/renderer'

// Utils
import { maskCnpj, MaskPhoneNumber } from '@/lib/utils'
import { getPdfImageSrc } from '@/lib/image-proxy'

// Icons
import {
  EmailIcon,
  PhoneIcon,
  WebsiteIcon,
  LinkedinIcon,
  FacebookIcon,
  InstagramIcon,
} from '@/assets/icons/PdfIcons'

const styles = StyleSheet.create({
  header: {
    width: '100%',
    display: 'flex',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#F2F4F7',
    paddingHorizontal: 30,
    paddingVertical: 10,
    minHeight: 76,
  },
  logo: {
    width: 80,
    height: 56,
    objectFit: 'contain',
  },
  companyInfo: {
    fontSize: 8,
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'flex-start',
    justifyContent: 'center',
    gap: 4,
  },
  companyName: {
    fontSize: 9,
    fontWeight: 'bold',
    marginBottom: 2,
  },
  socialInfo: {
    flexDirection: 'column',
    alignItems: 'flex-end',
    justifyContent: 'center',
    width: '25%',
    paddingRight: 0,
  },
  flexRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    justifyContent: 'flex-end',
  },
  textRightSmall: {
    fontSize: 7,
    textAlign: 'right',
  },
  companyLogoContainer: {
    width: '35%',
  },
  companyInfoLarge: {
    fontSize: 8,
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'flex-start',
    justifyContent: 'center',
    gap: 4,
    width: '50%',
  },
})

type CompanyAddress = {
  street?: string
  number?: string
  neighborhood?: string
  city?: string
  state?: string
  zipCode?: string
}

type SocialNetworks = {
  instagram?: string
  facebook?: string
  linkedin?: string
}

type CompanyInfo = {
  name?: string
  cnpj?: string
  logo?: string
  logoUrl?: string
  /** Cabeçalho personalizado (23/12/2026): a imagem no lugar da faixa */
  headerImageUrl?: string | null
  email?: string
  phone?: string
  mobile?: string
  siteUrl?: string
  address?: CompanyAddress
  socialNetworks?: SocialNetworks
}

interface Props {
  company?: CompanyInfo
  /** Cor da marca da empresa que emite o documento: uma faixa no pé do
   * cabeçalho (src/lib/theme/document.ts). Sem ela, o cabeçalho de sempre. */
  accent?: string | null
}

function hasPrintableValue(value?: string | number | null) {
  return String(value ?? '').trim().length > 0
}

export function PdfHeader({ company, accent }: Props) {
  // Com o cabeçalho personalizado, a imagem da empresa ocupa a faixa inteira
  // (a largura da folha; a altura sai da proporção, de 20 a 30 mm). A faixa
  // da cor da marca continua embaixo, como na automática
  if (company?.headerImageUrl) {
    return (
      <View
        style={
          accent ? { borderBottomWidth: 4, borderBottomColor: accent } : {}
        }
      >
        <PDFImage
          src={getPdfImageSrc(company.headerImageUrl)}
          style={{ width: '100%' }}
        />
      </View>
    )
  }

  return (
    <View
      style={
        accent
          ? [styles.header, { borderBottomWidth: 4, borderBottomColor: accent }]
          : styles.header
      }
    >
      <View style={styles.companyLogoContainer}>
        <PDFImage
          src={getPdfImageSrc(company?.logo || company?.logoUrl)}
          style={styles.logo}
        />
      </View>
      <View style={styles.companyInfoLarge}>
        <Text style={styles.companyName}>{company?.name}</Text>
        {company?.cnpj && <Text>{maskCnpj(company?.cnpj)}</Text>}
        <Text>
          {[company?.address?.street, company?.address?.number]
            .filter(Boolean)
            .join(', ')}
        </Text>
        <Text>
          {[
            company?.address?.neighborhood,
            company?.address?.city,
            company?.address?.state,
          ]
            .filter(Boolean)
            .join(', ')}
          {company?.address?.city || company?.address?.state ? '.' : ''}
        </Text>
      </View>
      <View style={styles.socialInfo}>
        {hasPrintableValue(company?.socialNetworks?.instagram) && (
          <View style={styles.flexRow}>
            <Text style={styles.textRightSmall}>
              {company?.socialNetworks?.instagram}
            </Text>
            <InstagramIcon />
          </View>
        )}
        {hasPrintableValue(company?.socialNetworks?.facebook) && (
          <View style={styles.flexRow}>
            <Text style={styles.textRightSmall}>
              {company?.socialNetworks?.facebook}
            </Text>
            <FacebookIcon />
          </View>
        )}
        {hasPrintableValue(company?.socialNetworks?.linkedin) && (
          <View style={styles.flexRow}>
            <Text style={styles.textRightSmall}>
              {company?.socialNetworks?.linkedin}
            </Text>
            <LinkedinIcon />
          </View>
        )}
        {hasPrintableValue(company?.siteUrl) && (
          <View style={styles.flexRow}>
            <Text style={styles.textRightSmall}>{company?.siteUrl}</Text>
            <WebsiteIcon />
          </View>
        )}
        {hasPrintableValue(company?.phone) && (
          <View style={styles.flexRow}>
            <Text style={styles.textRightSmall}>
              {MaskPhoneNumber(company?.phone)}
            </Text>
            <PhoneIcon />
          </View>
        )}
        {hasPrintableValue(company?.mobile) && (
          <View style={styles.flexRow}>
            <Text style={styles.textRightSmall}>
              {MaskPhoneNumber(company?.mobile)}
            </Text>
            <PhoneIcon />
          </View>
        )}
        {hasPrintableValue(company?.email) && (
          <View style={styles.flexRow}>
            <Text style={styles.textRightSmall}>{company?.email}</Text>
            <EmailIcon />
          </View>
        )}
      </View>
    </View>
  )
}
