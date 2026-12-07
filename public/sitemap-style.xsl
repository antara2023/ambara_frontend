<?xml version="1.0" encoding="UTF-8"?>
<!-- Shows the sitemaps as a readable table in a browser. Search engines ignore this file. -->
<xsl:stylesheet version="1.0" xmlns:xsl="http://www.w3.org/1999/XSL/Transform" xmlns:s="http://www.sitemaps.org/schemas/sitemap/0.9" exclude-result-prefixes="s">
  <xsl:output method="html" encoding="UTF-8" indent="yes"/>
  <xsl:template match="/">
    <html lang="en">
      <head>
        <title>Ambara XML Sitemap</title>
        <meta name="viewport" content="width=device-width, initial-scale=1"/>
        <style>
          body { font-family: Arial, sans-serif; background: #f7f6fb; color: #1b1630; margin: 32px; }
          table { width: 100%; border-collapse: collapse; margin-top: 20px; background: #fff; }
          th { background: #4338ca; color: #fff; padding: 10px; text-align: left; }
          td { padding: 9px 10px; border: 1px solid #ddd; word-break: break-all; }
          tr:nth-child(even) { background: #f1eff9; }
          a { color: #4338ca; text-decoration: none; }
        </style>
      </head>
      <body>
        <h1>Ambara XML Sitemap</h1>
        <xsl:if test="s:sitemapindex">
          <p><xsl:value-of select="count(s:sitemapindex/s:sitemap)"/> sitemaps</p>
          <table>
            <tr><th>Sitemap</th><th>Last modified</th></tr>
            <xsl:for-each select="s:sitemapindex/s:sitemap">
              <tr>
                <td><a href="{s:loc}"><xsl:value-of select="s:loc"/></a></td>
                <td><xsl:value-of select="s:lastmod"/></td>
              </tr>
            </xsl:for-each>
          </table>
        </xsl:if>
        <xsl:if test="s:urlset">
          <p><xsl:value-of select="count(s:urlset/s:url)"/> pages · <a href="/sitemap.xml">All sitemaps</a></p>
          <table>
            <tr><th>Page</th><th>Last modified</th><th>Changes</th><th>Priority</th></tr>
            <xsl:for-each select="s:urlset/s:url">
              <tr>
                <td><a href="{s:loc}"><xsl:value-of select="s:loc"/></a></td>
                <td><xsl:value-of select="s:lastmod"/></td>
                <td><xsl:value-of select="s:changefreq"/></td>
                <td><xsl:value-of select="s:priority"/></td>
              </tr>
            </xsl:for-each>
          </table>
        </xsl:if>
      </body>
    </html>
  </xsl:template>
</xsl:stylesheet>
