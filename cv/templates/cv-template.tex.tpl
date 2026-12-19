\documentclass[a4paper]{article}

\usepackage[left=40.75pt,right=40.75pt,top=34pt,bottom=36pt,noheadfoot]{geometry}
\usepackage{fontspec}
\usepackage{fontawesome5}
\usepackage{xcolor}
\usepackage{graphicx}
\usepackage{tikz}
\usepackage{enumitem}
\usepackage{etoolbox}
\usepackage{mdframed}
\usepackage{needspace}
\usepackage{ragged2e}
\usepackage[normalem]{ulem}
\usepackage[hidelinks]{hyperref}
\urlstyle{same}

\pagestyle{empty}
\setlength{\parindent}{0pt}
\setlength{\parskip}{0pt}
\setlist[itemize]{
  leftmargin=12pt,
  labelsep=5pt,
  itemsep=0pt,
  topsep=0pt,
  parsep=0pt,
  partopsep=0pt,
  label={\raisebox{0.4pt}{\scriptsize\textbullet}}
}

% Keep all text black; section backgrounds carry the color.
\colorlet{CVHeading}{black}
\colorlet{CVTitle}{black}
\colorlet{CVBody}{black}
\colorlet{CVSecondary}{black}
\colorlet{CVMuted}{black}
\colorlet{CVVenue}{black}

% Soft, Figma-inspired panels, kept light for small text and printing.
\definecolor{CVBgResearch}{HTML}{FFF4CF}
\definecolor{CVBgEducation}{HTML}{EDF1FF}
\definecolor{CVBgExperience}{HTML}{FFEDE5}
\definecolor{CVBgPublications}{HTML}{F0EAFF}
\definecolor{CVBgPresentations}{HTML}{E5F3EA}
\definecolor{CVBgLanguages}{HTML}{F5EFE7}

% Use fixed weights so XeLaTeX embeds true regular, bold and italic faces.
\setmainfont[
  Path=fonts/,
  Extension=.ttf,
  UprightFont=*-Regular,
  ItalicFont=*-Italic,
  BoldFont=*-Bold,
  BoldItalicFont=*-BoldItalic,
  Ligatures=TeX
]{HankenGrotesk}
\IfFileExists{fonts/NotoSansJP-Regular.ttf}{%
  \usepackage{xeCJK}
  \setCJKmainfont[
    Path=fonts/,
    Extension=.ttf,
    UprightFont=*-Regular,
    BoldFont=*-Bold,
    ItalicFont=*-Regular,
    BoldItalicFont=*-Bold
  ]{NotoSansJP}
}{}
\tracinglostchars=3

\newcommand{\cvfont}{\normalfont}

% Shared type scale: body, group headings, section headings, and name.
\newcommand{\cvbodysize}{\fontsize{8.5}{11}\selectfont}
\newcommand{\cvitemtitlesize}{\fontsize{8.5}{11}\selectfont}
\newcommand{\cvgroupsize}{\fontsize{10}{12}\selectfont}
\newcommand{\cvsectionsize}{\fontsize{12}{14}\selectfont}
\newcommand{\cvnamesize}{\fontsize{19}{21}\selectfont}

% Research Interest and all entry details share this body font.
% Entry titles remain separately styled so they can be adjusted independently.
\newcommand{\cvbodyfont}{\cvfont\cvbodysize}

\newlength{\CVDateWidth}
\newlength{\CVGap}
% Use the same date and content columns for all dated entries.
\setlength{\CVDateWidth}{118pt}
\setlength{\CVGap}{10pt}
\newlength{\CVPublicationSpacing}
\setlength{\CVPublicationSpacing}{7pt}

\newcommand{\sectionfont}{\cvfont\cvsectionsize\bfseries\color{CVHeading}}
\newcommand{\majorsectionfont}{\sectionfont}
\newcommand{\contactfont}{\cvfont\cvbodysize\color{CVSecondary}}
\newcommand{\contactheadingfont}{\sectionfont}
\newcommand{\cvcontacticon}[2]{%
  \href{#1}{{\cvfont\fontsize{11}{13}\selectfont\makebox[14pt][c]{#2}}}%
}
\newsavebox{\CVContactBox}
\newlength{\CVHeaderSpace}
\newcommand{\cvnamefont}{\cvfont\cvnamesize\bfseries\color{CVHeading}\addfontfeatures{LetterSpace=-1}}
\newcommand{\cvidentityfont}{\cvfont\cvbodysize\color{CVMuted}}

\newcommand{\cvdatefont}{\cvfont\cvbodysize\color{CVMuted}}
\newcommand{\cvtitlefont}{\cvfont\cvitemtitlesize\bfseries\color{CVTitle}}
\newcommand{\cvorgfont}{\cvbodyfont\itshape\color{CVVenue}}
\newcommand{\cvdescfont}{\cvbodyfont\color{CVBody}}

\newcommand{\cvmetaemph}{\cvfont\cvbodysize\itshape\color{CVMuted}}
\newcommand{\cvmetabold}{\cvfont\cvbodysize\bfseries\color{CVMuted}}

\newcommand{\cvgroupfont}{\cvfont\cvgroupsize\bfseries\color{CVHeading}}
\newcommand{\cvpubtitlefont}{\cvtitlefont}
\newcommand{\cvpubauthorsfont}{\cvbodyfont\color{CVSecondary}}
\newcommand{\cvpubvenuefont}{\cvbodyfont\itshape\color{CVVenue}}
\newcommand{\cvpubdetailsfont}{\cvbodyfont\color{CVMuted}}

\newcommand{\cvsectionheading}[1]{%
  \Needspace{4\baselineskip}%
  \noindent{\sectionfont #1\par}%
  \vspace{7pt}%
}

\newmdenv[
  skipabove=0pt,
  skipbelow=15pt,
  leftmargin=0pt,
  rightmargin=0pt,
  innerleftmargin=16.2pt, % Preserve the content inset without the former 1.2pt rule.
  innerrightmargin=12pt,
  innertopmargin=8pt,
  innerbottommargin=8pt,
  splittopskip=4pt,
  splitbottomskip=4pt,
  linewidth=0pt,
  topline=false,
  rightline=false,
  bottomline=false,
  leftline=false
]{cvsectionblock}

\newenvironment{cvsection}[2]{%
  \Needspace{9\baselineskip}% Keep the heading and the first entry together.
  \begin{cvsectionblock}[backgroundcolor=#1]
    \cvsectionheading{#2}%
}{%
  \end{cvsectionblock}
}

\newenvironment{cvcontentcolumn}{%
  \par
  \setlength{\leftskip}{\dimexpr\CVDateWidth+\CVGap\relax}%
}{\par}

\newcommand{\cventry}[5][5pt]{%
  \Needspace{3\baselineskip}%
  \begin{list}{}{%
    \setlength{\leftmargin}{\dimexpr\CVDateWidth+\CVGap\relax}%
    \setlength{\labelwidth}{\CVDateWidth}%
    \setlength{\labelsep}{\CVGap}%
    \setlength{\rightmargin}{0pt}%
    \setlength{\topsep}{0pt}%
    \setlength{\partopsep}{0pt}%
    \setlength{\parsep}{0pt}%
    \setlength{\itemsep}{0pt}%
  }%
  % Start the line before applying color, so the top-aligned date box uses
  % the first text baseline rather than a leading color special.
  \item[{\makebox[\CVDateWidth][l]{\parbox[t]{\CVDateWidth}{\RaggedRight\leavevmode{\cvdatefont #2}}}}]%
    \RaggedRight
    {\cvtitlefont #3\par}%
    \ifstrempty{#4}{}{{\cvorgfont #4\par}}%
    \ifstrempty{#5}{}{{\cvdescfont #5\par}}%
  \end{list}%
  \vspace{#1}%
}

\newcommand{\cvpublication}[5]{%
  \Needspace{4\baselineskip}%
  % The section may break between papers, but not between a title and its metadata.
  \noindent\begin{minipage}[t]{\linewidth}
    \setlength{\RaggedRightRightskip}{0pt plus 1fil}% Wrap long titles and venue details.
    \cventry[0pt]{#1}{{\cvpubtitlefont #2}}{}{%
      {\cvpubauthorsfont #3\par}%
      {\cvpubvenuefont #4\par}%
      \ifstrempty{#5}{}{{\cvpubdetailsfont #5\par}}%
    }%
  \end{minipage}\par
  \vspace{\CVPublicationSpacing}%
}

\newcommand{\cvgroupheading}[1]{%
  \Needspace{6\baselineskip}% Keep the heading with the first publication.
  {\cvgroupfont #1\par}%
  \vspace{5pt}%
}

\newcommand{\placednode}[4]{%
  \node[anchor=north west, inner sep=0pt] at
    ([xshift=#1,yshift=-#2]current page.north west)
    {\begin{minipage}[t]{#3}#4\end{minipage}};%
}

\begin{document}
\thispagestyle{empty}

\begin{lrbox}{\CVContactBox}%
  \begin{minipage}[t]{235pt}
    \raggedright
@@CONTACT_BLOCK@@
  \end{minipage}%
\end{lrbox}
% Grow the header clearance automatically when contact URLs wrap.
\setlength{\CVHeaderSpace}{\dimexpr\ht\CVContactBox+\dp\CVContactBox\relax}
\ifdim\CVHeaderSpace<103pt
  \setlength{\CVHeaderSpace}{103pt}
\fi

\begin{tikzpicture}[remember picture,overlay]
  \node[anchor=north west, inner sep=0pt] at
    ([xshift=46.92pt,yshift=-25.56pt]current page.north west)
    {\usebox{\CVContactBox}};

  \IfFileExists{profile.pdf}{%
    \node[anchor=north west, inner sep=0pt] at
      ([xshift=448pt,yshift=-28.7pt]current page.north west)
      {\includegraphics[width=84pt,height=112pt,keepaspectratio]{@@PHOTO_PATH@@}};
  }{}

  \placednode{191.29pt}{85.2pt}{242.6pt}{%
@@IDENTITY_BLOCK@@
  }
\end{tikzpicture}

\vspace*{\CVHeaderSpace}

\begin{cvsection}{CVBgResearch}{@@PROFILE_HEADING@@}
@@PROFILE_BLOCK@@
\end{cvsection}

\begin{cvsection}{CVBgEducation}{@@EDUCATION_HEADING@@}
@@EDUCATION_ENTRIES@@
\end{cvsection}

\begin{cvsection}{CVBgExperience}{@@WORK_HEADING@@}
@@WORK_ENTRIES@@
\end{cvsection}

\begin{cvsection}{CVBgPublications}{@@PUBLICATIONS_HEADING@@}
@@PUBLICATIONS_BLOCK@@
\end{cvsection}

\begin{cvsection}{CVBgPresentations}{@@PRESENTATIONS_HEADING@@}
@@PRESENTATIONS_BLOCK@@
\end{cvsection}

@@LANGUAGES_BLOCK@@

\end{document}
