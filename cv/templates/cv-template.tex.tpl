\documentclass[a4paper]{article}

\usepackage[left=40.75pt,right=40.75pt,top=34pt,bottom=36pt,noheadfoot]{geometry}
\usepackage{fontspec}
\usepackage{fontawesome5}
\usepackage{xcolor}
\usepackage{graphicx}
\usepackage{enumitem}
\usepackage{etoolbox}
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

% Monochrome text and rules, with the paper left unpainted.
\colorlet{CVRule}{black!35}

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
\newcommand{\cvbodysize}{\fontsize{9.5}{12.5}\selectfont}
\newcommand{\cvitemtitlesize}{\fontsize{9.5}{12.5}\selectfont}
\newcommand{\cvgroupsize}{\fontsize{10}{12}\selectfont}
\newcommand{\cvsectionsize}{\fontsize{12}{14}\selectfont}
\newcommand{\cvnamesize}{\fontsize{22}{25}\selectfont}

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

\newcommand{\sectionfont}{\cvfont\cvsectionsize\bfseries}
\newcommand{\contactfont}{\cvfont\cvbodysize}
\newcommand{\contactheadingfont}{\sectionfont}
\newcommand{\cvcontacticon}[2]{%
  \href{#1}{{\cvfont\fontsize{11}{13}\selectfont\makebox[14pt][c]{#2}}}%
}
\newcommand{\cvnamefont}{\cvfont\cvnamesize\bfseries\addfontfeatures{LetterSpace=-1}}
\newcommand{\cvidentityfont}{\cvfont\cvbodysize}

\newcommand{\cvdatefont}{\cvfont\cvbodysize}
\newcommand{\cvtitlefont}{\cvfont\cvitemtitlesize\bfseries}
\newcommand{\cvorgfont}{\cvbodyfont\itshape}
\newcommand{\cvdescfont}{\cvbodyfont}

\newcommand{\cvmetaemph}{\cvfont\cvbodysize\itshape}
\newcommand{\cvmetabold}{\cvfont\cvbodysize\bfseries}

\newcommand{\cvgroupfont}{\cvfont\cvgroupsize\bfseries}
\newcommand{\cvpubtitlefont}{\cvtitlefont}
\newcommand{\cvpubauthorsfont}{\cvbodyfont}
\newcommand{\cvpubvenuefont}{\cvbodyfont\itshape}
\newcommand{\cvpubdetailsfont}{\cvbodyfont}

\newenvironment{cvsection}[1]{%
  \par\addvspace{17pt}%
  \Needspace{5\baselineskip}%
  {\sectionfont #1\par}%
  \nobreak\vspace{3pt}%
  {\color{CVRule}\hrule height 0.4pt}%
  \nobreak\vspace{7pt}%
}{\par}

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

\begin{document}

% Keep the header in the normal flow so wrapped names and addresses add height.
\newlength{\CVIdentityWidth}
\IfFileExists{@@PHOTO_PATH@@}{\setlength{\CVIdentityWidth}{0.41\linewidth}}{\setlength{\CVIdentityWidth}{0.54\linewidth}}
\noindent
\begin{minipage}[t]{\CVIdentityWidth}
  \vspace{0pt}\raggedright
@@IDENTITY_BLOCK@@
\end{minipage}\hfill
\begin{minipage}[t]{0.40\linewidth}
  \vspace{0pt}\raggedleft
@@CONTACT_BLOCK@@
\end{minipage}%
\IfFileExists{@@PHOTO_PATH@@}{%
  \hfill\begin{minipage}[t]{0.16\linewidth}
    \vspace{0pt}\raggedleft
    \includegraphics[width=\linewidth,height=108pt,keepaspectratio]{@@PHOTO_PATH@@}
  \end{minipage}%
}{}\par

@@PROFILE_BLOCK@@

@@EXPERIENCE_BLOCK@@

@@EDUCATION_BLOCK@@

@@AWARDS_BLOCK@@

@@GRANTS_BLOCK@@

@@PUBLICATIONS_BLOCK@@

@@PRESENTATIONS_BLOCK@@

@@LANGUAGES_BLOCK@@

\end{document}
